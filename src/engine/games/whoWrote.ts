// Kim Yazdı?: herkes aynı soruya isimsiz cevap yazar; cevaplar tek tek gösterilir, sahibini tahmin edilir.
import { shuffle } from '../../questions/rng';
import type { GameModule } from '../engine';
import { activePlayers, bump, give, isGm, log, nameOf } from '../helpers';
import type { Ctx, HostState } from '../state';

const MAX_ANSWER = 100;

export const PROMPTS = [
  'Gizlice en çok dinlediğin şarkı ne?',
  'Hayatında yediğin en tuhaf şey neydi?',
  'Bir günlüğüne görünmez olsan ilk ne yapardın?',
  'En saçma korkun ne?',
  'Kimseye söylemediğin küçük bir takıntın?',
  'Çocukken büyüyünce ne olacaktın?',
  'Lotodan büyük ikramiye çıksa alacağın ilk gereksiz şey?',
  'En son neye kahkahalarla güldün?',
  'Telefonunda en utanacağın uygulama ya da arama ne?',
  'Kendine bir süper güç seç ve ne için kullanacağını yaz.',
  'En kötü yemek denemen neydi?',
  'Bu grupla ıssız adaya düşsek yanına alacağın tek eşya?',
  'En son söylediğin küçük yalan neydi?',
  'Bir film adıyla aşk hayatını özetle.',
  'Sabah seni en çok sinirlendiren şey?',
  'Gece yarısı buzdolabından ilk neyi alırsın?',
  'Ünlü olsan ne yüzünden olurdun?',
  'Hayatında en gereksiz para harcadığın şey?',
  'Çocukluğundan kalma en utanç verici anın?',
  'Bir gün boyunca başka biri olsan kim olurdun?',
  'Asla itiraf etmeyeceğin ama sevdiğin dizi ya da program?',
  'Kendi mezar taşına yazılacak cümle?',
  'En garip rüyan neydi?',
  'Bu gece eve nasıl dönmek isterdin?',
  'Birine verdiğin en kötü tavsiye?',
  'Telefonsuz kalsan ilk bir saatte ne yaparsın?',
  'Seni anında mutlu eden şey?',
  'Dans ederken imza hareketin ne?',
  'Okulda yakalandığın en komik an?',
  'Bu gruptan birine söylemek istediğin ama söylemediğin bir iltifat?',
];

interface Data {
  prompt: string;
  used: string[];
  phase: 'write' | 'guess' | 'reveal';
  answers: Record<string, string>;
  /** Gösterilecek cevapların sahipleri, karışık sırayla. */
  order: string[];
  at: number;
  guesses: Record<string, string>;
}

const author = (data: Data) => data.order[data.at]!;
const guessers = (state: HostState, data: Data) => activePlayers(state).filter((p) => p.id !== author(data));

function startGuessing(ctx: Ctx, data: Data) {
  data.order = shuffle(Object.keys(data.answers), ctx.rng);
  data.at = 0;
  data.guesses = {};
  data.phase = 'guess';
}

function reveal(ctx: Ctx, data: Data) {
  data.phase = 'reveal';
  const owner = author(data);
  let hits = 0;
  for (const [id, guess] of Object.entries(data.guesses)) {
    if (guess === owner) {
      hits++;
      give(ctx, id, 'whowrote', 1);
      bump(ctx, id, 'guessed');
    } else bump(ctx, owner, 'mystery');
  }
  // Kimse bilemediyse saklanmayı başaran yazar kazanır.
  if (!hits && Object.keys(data.guesses).length) give(ctx, owner, 'whowrote', 1);
  log(ctx, 'whowrote', `“${data.prompt}” → ${nameOf(ctx.state, owner)}: “${data.answers[owner]}” (${hits} kişi bildi)`, !hits);
}

const allWrote = (ctx: Ctx, data: Data) => {
  const players = activePlayers(ctx.state);
  return players.length > 1 && players.every((p) => data.answers[p.id]);
};
const allGuessed = (ctx: Ctx, data: Data) => guessers(ctx.state, data).every((p) => data.guesses[p.id]);

export const whoWrote: GameModule<Data> = {
  async start(ctx) {
    const prompt = PROMPTS[Math.floor(ctx.rng() * PROMPTS.length)]!;
    return { prompt, used: [prompt], phase: 'write', answers: {}, order: [], at: 0, guesses: {} };
  },
  act(ctx, data, id, value) {
    if (data.phase === 'write') {
      const answer = value.slice(0, MAX_ANSWER);
      if (!answer) return;
      data.answers[id] = answer;
      if (allWrote(ctx, data)) startGuessing(ctx, data);
    } else if (data.phase === 'guess') {
      if (id === author(data) || value === id || ctx.state.players[value]?.status !== 'active') return;
      data.guesses[id] = value;
      if (allGuessed(ctx, data)) reveal(ctx, data);
    }
  },
  async next(ctx, data, id) {
    if (!isGm(ctx.state, id)) return true;
    if (data.phase === 'write') {
      // Erken basılan "sonraki" oyunu kapatmasın; bitirmek için GM menüsü var.
      if (Object.keys(data.answers).length < 2) return true;
      startGuessing(ctx, data);
    } else if (data.phase === 'guess') reveal(ctx, data);
    else if (data.at + 1 < data.order.length) {
      data.at++;
      data.guesses = {};
      data.phase = 'guess';
    } else {
      const fresh = PROMPTS.filter((p) => !data.used.includes(p));
      if (!fresh.length) return false;
      const prompt = fresh[Math.floor(ctx.rng() * fresh.length)]!;
      Object.assign(data, { prompt, used: [...data.used, prompt], phase: 'write', answers: {}, order: [], at: 0, guesses: {} });
      ctx.state.game!.round++;
    }
    return true;
  },
  auto: (data) => data.phase === 'reveal',
  gone(ctx, data, id) {
    delete data.guesses[id];
    if (data.phase === 'write') {
      delete data.answers[id];
      if (allWrote(ctx, data)) startGuessing(ctx, data);
      return;
    }
    const index = data.order.indexOf(id);
    const current = index === data.at;
    // Ayrılanın henüz gösterilmemiş (ya da şu an gösterilen) cevabı atlanır.
    if (index > data.at || (current && data.phase === 'guess' && index < data.order.length - 1)) data.order.splice(index, 1);
    if (data.phase !== 'guess') return;
    if (current) {
      data.guesses = {};
      if (index === data.order.length - 1 && data.order[index] === id) data.phase = 'reveal';
    } else if (allGuessed(ctx, data)) reveal(ctx, data);
  },
  pub(state, data) {
    const players = activePlayers(state);
    if (data.phase === 'write') {
      return {
        phase: data.phase,
        prompt: data.prompt,
        progress: { done: players.filter((p) => data.answers[p.id]).length, total: players.length },
      };
    }
    const owner = author(data);
    const others = guessers(state, data);
    return {
      phase: data.phase,
      title: `✍️ ${data.at + 1}/${data.order.length}: “${data.answers[owner]}”`,
      prompt: data.prompt,
      progress: { done: others.filter((p) => data.guesses[p.id]).length, total: others.length },
      reveal:
        data.phase === 'reveal'
          ? {
              title: `Yazan: ${nameOf(state, owner)}`,
              lines: [
                { label: '✅ Bilenler', names: others.filter((p) => data.guesses[p.id] === owner).map((p) => p.name), win: true },
                { label: '❌ Yanılanlar', names: others.filter((p) => data.guesses[p.id] && data.guesses[p.id] !== owner).map((p) => p.name) },
              ],
            }
          : undefined,
    };
  },
  priv(state, data, id) {
    if (data.phase === 'write') {
      return {
        info: data.answers[id] ? [`Cevabın: “${data.answers[id]}” (değiştirebilirsin)`] : undefined,
        action: { command: 'act', title: 'Cevabını yaz; kimse adını görmeyecek', options: [], input: { placeholder: 'Cevabın', max: MAX_ANSWER } },
      };
    }
    if (data.phase !== 'guess') return {};
    if (id === author(data)) return { info: ['Bu senin cevabın. Belli etme! 🤫'] };
    return {
      action: {
        command: 'act',
        title: 'Sence bunu kim yazdı?',
        options: activePlayers(state).filter((p) => p.id !== id).map((p) => ({ value: p.id, label: p.name })),
        selected: data.guesses[id],
      },
    };
  },
};

// Kim Yazdı?: herkes aynı soruya isimsiz cevap yazar; cevaplar tek tek gösterilir, sahibini tahmin edilir.
import { BASE_LIBRARY } from '../../questions/library';
import { shuffle } from '../../questions/rng';
import { MULTIPLIERS } from '../../score';
import type { Difficulty, Question } from '../../types';
import { askPlayers, parseScore, scoreAction, scored } from '../custom';
import type { GameModule } from '../engine';
import { activePlayers, bump, give, isGm, levelsOf, log, nameOf } from '../helpers';
import type { Ctx, HostState } from '../state';

const MAX_ANSWER = 100;

interface Data {
  prompt: string;
  /** Sorunun zorluğu; puan çarpanını belirler. */
  level: Difficulty;
  used: string[];
  /** Oyuncuların sorusu; çarpanı buradan gelir. */
  own?: Question | null;
  /** Sıradaki soruyu oyuncular soracak. */
  ask?: boolean;
  phase: 'score' | 'write' | 'guess' | 'reveal';
  answers: Record<string, string>;
  /** Gösterilecek cevapların sahipleri, karışık sırayla. */
  order: string[];
  at: number;
  guesses: Record<string, string>;
}

/** Seçili zorluklardan, bu oyunda sorulmamış bir soru; kalmadıysa null. */
function pick(ctx: Ctx, used: string[]): { prompt: string; level: Difficulty } | null {
  const lists = ctx.lists?.('whoWrote') ?? BASE_LIBRARY.whoWrote;
  const open = levelsOf(ctx.state)
    .map((level) => ({ level, fresh: lists[level].filter((p) => !used.includes(p)) }))
    .filter((o) => o.fresh.length);
  const chosen = open[Math.floor(ctx.rng() * open.length)];
  return chosen ? { level: chosen.level, prompt: chosen.fresh[Math.floor(ctx.rng() * chosen.fresh.length)]! } : null;
}

const xOf = (data: Data) => data.own?.x || MULTIPLIERS[data.level];

const EMPTY = { answers: {}, order: [], at: 0, guesses: {}, ask: false };
/** Soruyu oyuncular belirliyor, GM çarpanı girecek. */
function askNow(data: Data) {
  const own = askPlayers('soruyu');
  Object.assign(data, structuredClone(EMPTY), { own, prompt: own.text, phase: 'score' });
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
      give(ctx, id, 'whowrote', xOf(data));
      bump(ctx, id, 'guessed');
    } else bump(ctx, owner, 'mystery');
  }
  // Kimse bilemediyse saklanmayı başaran yazar kazanır.
  if (!hits && Object.keys(data.guesses).length) give(ctx, owner, 'whowrote', xOf(data));
  log(ctx, 'whowrote', `“${data.prompt}” → ${nameOf(ctx.state, owner)}: “${data.answers[owner]}” (${hits} kişi bildi)`, !hits);
}

const allWrote = (ctx: Ctx, data: Data) => {
  const players = activePlayers(ctx.state);
  return players.length > 1 && players.every((p) => data.answers[p.id]);
};
const allGuessed = (ctx: Ctx, data: Data) => guessers(ctx.state, data).every((p) => data.guesses[p.id]);

export const whoWrote: GameModule<Data> = {
  async start(ctx) {
    const first = pick(ctx, [])!;
    return { ...first, used: [first.prompt], phase: 'write', answers: {}, order: [], at: 0, guesses: {} };
  },
  act(ctx, data, id, value) {
    if (data.phase === 'score') {
      const x = parseScore(value);
      if (!isGm(ctx.state, id) || x === null) return;
      data.own = scored(data.own!, x);
      Object.assign(data, { prompt: data.own.text, phase: 'write' });
    } else if (data.phase === 'write') {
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
    else if (data.phase === 'reveal' && data.at + 1 < data.order.length) {
      data.at++;
      data.guesses = {};
      data.phase = 'guess';
    } else if (data.phase === 'reveal' && data.ask) {
      askNow(data);
      ctx.state.game!.round++;
    } else {
      const skipped = data.phase === 'score';
      const fresh = pick(ctx, data.used);
      if (!fresh) return false;
      Object.assign(data, structuredClone(EMPTY), { ...fresh, own: null, used: [...data.used, fresh.prompt], phase: 'write' });
      // Oyuncu sorusu atlanırsa yerine havuzdan soru gelir.
      if (!skipped) ctx.state.game!.round++;
    }
    return true;
  },
  askState: (_s, data) =>
    data.phase === 'score' || (data.phase === 'write' && data.own) ? 'asking' : data.ask ? 'queued' : 'open',
  askPlayers(ctx, data) {
    const last = data.phase === 'reveal' && data.at === data.order.length - 1;
    if (data.phase !== 'write' && !last) data.ask = !data.ask; // kalan cevaplar tahmin edilsin
    else {
      askNow(data);
      if (last) ctx.state.game!.round++;
    }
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
  // Aralık: bir sorunun bütün cevapları.
  checkpoint: (_s, data) => data.phase === 'reveal' && data.at === data.order.length - 1,
  pub(state, data) {
    const players = activePlayers(state);
    if (data.phase === 'score') return { phase: data.phase, prompt: data.prompt };
    if (data.phase === 'write') {
      return {
        phase: data.phase,
        prompt: data.prompt,
        x: xOf(data),
        progress: { done: players.filter((p) => data.answers[p.id]).length, total: players.length },
        answered: players.filter((p) => data.answers[p.id]).map((p) => p.id),
      };
    }
    const owner = author(data);
    const others = guessers(state, data);
    return {
      phase: data.phase,
      subjectId: data.phase === 'reveal' ? owner : undefined,
      title: `✍️ ${data.at + 1}/${data.order.length}: “${data.answers[owner]}”`,
      focus: data.answers[owner],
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
    if (data.phase === 'score') return isGm(state, id) ? { action: scoreAction() } : {};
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

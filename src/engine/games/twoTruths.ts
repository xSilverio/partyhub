// İki Doğru Bir Yalan: herkes telefonda üç cümle yazar; sırayla gösterilir, grup yalanı bulur.
import { shuffle } from '../../questions/rng';
import { levelMultiplier } from '../../score';
import type { GameModule } from '../engine';
import { activePlayers, bump, give, isGm, levelsOf, log, nameOf } from '../helpers';
import type { Ctx, HostState } from '../state';

const MAX_LINE = 90;
/** Yazan, kandırdığı her kişi için yarım puan alır. */
const FOOL_SHARE = 0.5;
const STEPS = ['1/3: doğru bir şey yaz', '2/3: bir doğru daha yaz', '3/3: şimdi YALAN olanı yaz'];

interface Data {
  phase: 'write' | 'guess' | 'reveal';
  /** Yazım sırası: iki doğru, sonra yalan. */
  lines: Record<string, string[]>;
  /** Anlatma sırası. */
  order: string[];
  at: number;
  /** Ekrandaki cümleler (karışık) ve yalanın yeri. */
  shown: string[];
  lie: number;
  guesses: Record<string, number>;
}

const fresh = (): Data => ({ phase: 'write', lines: {}, order: [], at: 0, shown: [], lie: 0, guesses: {} });
const author = (data: Data) => data.order[data.at]!;
const guessers = (state: HostState, data: Data) => activePlayers(state).filter((p) => p.id !== author(data));
const ready = (state: HostState, data: Data) => activePlayers(state).filter((p) => data.lines[p.id]?.length === 3);

/** Sıradaki, hâlâ partide olan yazar; kimse kalmadıysa yeni yazma turu. */
function show(ctx: Ctx, data: Data, index: number) {
  while (index < data.order.length && ctx.state.players[data.order[index]!]?.status !== 'active') index++;
  if (index >= data.order.length) {
    Object.assign(data, fresh());
    ctx.state.game!.round++;
    return;
  }
  const lines = data.lines[data.order[index]!]!;
  const order = shuffle([0, 1, 2], ctx.rng);
  Object.assign(data, { phase: 'guess', at: index, shown: order.map((i) => lines[i]!), lie: order.indexOf(2), guesses: {} });
}

function start(ctx: Ctx, data: Data) {
  data.order = shuffle(ready(ctx.state, data).map((p) => p.id), ctx.rng);
  show(ctx, data, 0);
}

function reveal(ctx: Ctx, data: Data) {
  data.phase = 'reveal';
  const owner = author(data);
  const x = levelMultiplier(levelsOf(ctx.state));
  let fooled = 0;
  for (const [id, guess] of Object.entries(data.guesses)) {
    if (guess === data.lie) {
      give(ctx, id, 'twotruths', x);
      bump(ctx, id, 'guessed');
    } else {
      fooled++;
      give(ctx, owner, 'twotruths', x * FOOL_SHARE);
      bump(ctx, owner, 'mystery');
    }
  }
  log(ctx, 'twotruths', `${nameOf(ctx.state, owner)} yalanı: “${data.shown[data.lie]}” (${fooled} kişi kandı)`, fooled > 1);
}

const allWrote = (ctx: Ctx, data: Data) => {
  const count = activePlayers(ctx.state).length;
  return count > 1 && ready(ctx.state, data).length === count;
};
const allGuessed = (ctx: Ctx, data: Data) => guessers(ctx.state, data).every((p) => data.guesses[p.id] !== undefined);

export const twoTruths: GameModule<Data> = {
  async start() {
    return fresh();
  },
  act(ctx, data, id, value) {
    if (data.phase === 'write') {
      const mine = data.lines[id] ?? [];
      if (value === 'redo') {
        delete data.lines[id];
        return;
      }
      const line = value.slice(0, MAX_LINE).trim();
      // Aynı cümle iki kez gönderilirse (çift dokunuş) sayılmaz.
      const same = (other: string) => other.toLocaleLowerCase('tr') === line.toLocaleLowerCase('tr');
      if (!line || mine.length >= 3 || mine.some(same)) return;
      data.lines[id] = [...mine, line];
      if (allWrote(ctx, data)) start(ctx, data);
    } else if (data.phase === 'guess') {
      const pick = ['0', '1', '2'].indexOf(value);
      if (pick < 0 || id === author(data)) return;
      data.guesses[id] = pick;
      if (allGuessed(ctx, data)) reveal(ctx, data);
    }
  },
  async next(ctx, data, id) {
    if (!isGm(ctx.state, id)) return true;
    // Kimse üç cümlesini bitirmeden geçilemez.
    if (data.phase === 'write') {
      if (ready(ctx.state, data).length) start(ctx, data);
    } else if (data.phase === 'guess') reveal(ctx, data);
    else show(ctx, data, data.at + 1);
    return true;
  },
  auto: (data) => data.phase === 'reveal',
  gone(ctx, data, id) {
    delete data.guesses[id];
    if (data.phase === 'write') {
      delete data.lines[id];
      if (allWrote(ctx, data)) start(ctx, data);
    } else if (data.phase === 'guess') {
      if (id === author(data)) show(ctx, data, data.at + 1);
      else if (allGuessed(ctx, data)) reveal(ctx, data);
    }
  },
  // Aralık: herkesin anlattığı tur.
  checkpoint: (_s, data) => data.phase === 'reveal' && data.at === data.order.length - 1,
  pub(state, data) {
    const players = activePlayers(state);
    if (data.phase === 'write') {
      return {
        phase: data.phase,
        prompt: 'Telefonuna kendin hakkında iki doğru, bir yalan yaz.',
        progress: { done: ready(state, data).length, total: players.length },
        answered: ready(state, data).map((p) => p.id),
      };
    }
    const owner = author(data);
    const others = guessers(state, data);
    const shown = data.phase === 'reveal';
    const names = (hit: boolean) => others.filter((p) => data.guesses[p.id] !== undefined && (data.guesses[p.id] === data.lie) === hit).map((p) => p.name);
    return {
      phase: data.phase,
      title: `🤥 ${data.at + 1}/${data.order.length}: ${nameOf(state, owner)} anlatıyor`,
      prompt: 'Hangisi yalan?',
      activeId: owner,
      answered: shown ? undefined : others.filter((p) => data.guesses[p.id] !== undefined).map((p) => p.id),
      choices: shown ? undefined : data.shown.map((line, i) => `${i + 1}. ${line}`),
      progress: { done: others.filter((p) => data.guesses[p.id] !== undefined).length, total: others.length },
      reveal: shown
        ? {
            title: `Yalan: “${data.shown[data.lie]}”`,
            lines: [
              { label: '✅ Yakalayanlar', names: names(true), win: true },
              { label: '❌ Kananlar', names: names(false) },
            ],
          }
        : undefined,
    };
  },
  priv(state, data, id) {
    if (data.phase === 'write') {
      const mine = data.lines[id] ?? [];
      const info = mine.map((line, i) => `${i === 2 ? '🤥' : '✅'} ${line}`);
      const redo = mine.length ? [{ value: 'redo', label: 'Baştan yaz', icon: '↩️' }] : [];
      const done = mine.length === 3;
      return {
        info,
        action: {
          command: 'act',
          title: done ? 'Hazırsın; diğerleri bekleniyor' : STEPS[mine.length]!,
          options: redo,
          ...(done ? {} : { input: { placeholder: 'Cümlen', max: MAX_LINE } }),
        },
      };
    }
    if (data.phase !== 'guess') return {};
    if (id === author(data)) return { info: ['Bunlar senin cümlelerin. Belli etme! 🤫'] };
    return {
      action: {
        command: 'act',
        title: 'Yalan olana dokun',
        options: data.shown.map((line, i) => ({ value: String(i), label: line })),
        selected: data.guesses[id] === undefined ? undefined : String(data.guesses[id]),
      },
    };
  },
};

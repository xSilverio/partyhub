// Beni Tanıyor musun?: her oyuncu hakkında 3 soru; kendisi cevaplar, diğerleri cevabını tahmin eder.
import type { KnowQuestion } from '../../questions/know';
import { BASE_LIBRARY } from '../../questions/library';
import type { GameModule } from '../engine';
import { activePlayers, bondOf, bump, give, isGm, log, nameOf } from '../helpers';
import type { Ctx, HostState } from '../state';

export const PER_PLAYER = 3;

interface Turn extends KnowQuestion {
  subject: string;
  /** Soruyu ve şıkları oyuncular sesli söylüyor. */
  own?: boolean;
}

const OWN = { q: '🗣️ Bu sefer soruyu oyuncular soruyor! Soruyu ve A, B, C, D şıklarını sesli söyleyin.', options: ['A', 'B', 'C', 'D'], own: true };

interface Data {
  turns: Turn[];
  at: number;
  phase: 'ask' | 'reveal' | 'result';
  answers: Record<string, string>;
  /** stats[tahminEden][kişi] = { doğru, toplam } */
  stats: Record<string, Record<string, { hit: number; total: number }>>;
}

const percent = (s: { hit: number; total: number }) => Math.round((s.hit / s.total) * 100);

function reveal(ctx: Ctx, data: Data) {
  data.phase = 'reveal';
  const { subject } = data.turns[data.at]!;
  const truth = data.answers[subject];
  // Kişi kendisi cevaplamadıysa soru sayılmaz.
  if (truth === undefined) return;
  for (const [id, answer] of Object.entries(data.answers)) {
    if (id === subject) continue;
    const s = ((data.stats[id] ??= {})[subject] ??= { hit: 0, total: 0 });
    s.total++;
    const bond = bondOf(ctx.state, id, subject);
    bond.total++;
    if (answer === truth) {
      s.hit++;
      bond.hit++;
      give(ctx, id, 'know');
      bump(ctx, id, 'guessed');
    } else bump(ctx, subject, 'mystery');
  }
}

const allAnswered = (ctx: Ctx, data: Data) => activePlayers(ctx.state).every((p) => data.answers[p.id] !== undefined);

/** Yalnızca hâlâ partide olanlar arasındaki sonuçlar. */
function pairs(state: HostState, data: Data) {
  const ids = activePlayers(state).map((p) => p.id);
  return ids.flatMap((by) =>
    ids.flatMap((about) => {
      const s = data.stats[by]?.[about];
      return s ? [{ by, about, hit: s.hit, total: s.total, percent: percent(s) }] : [];
    }),
  );
}

function average(rows: ReturnType<typeof pairs>, key: 'by' | 'about') {
  const sum: Record<string, { hit: number; total: number }> = {};
  for (const r of rows) {
    const s = (sum[r[key]] ??= { hit: 0, total: 0 });
    s.hit += r.hit;
    s.total += r.total;
  }
  return Object.entries(sum)
    .map(([id, s]) => ({ id, percent: percent(s) }))
    .sort((a, b) => b.percent - a.percent);
}

function resultLines(state: HostState, data: Data) {
  const rows = pairs(state, data);
  if (!rows.length) return [];
  const name = (id: string) => nameOf(state, id);
  const best = Math.max(...rows.map((r) => r.percent));
  const knowers = average(rows, 'by');
  const known = average(rows, 'about');
  const lowest = known[known.length - 1]!;
  return [
    { label: `💞 En iyi tanışanlar (%${best})`, names: rows.filter((r) => r.percent === best).map((r) => `${name(r.by)} → ${name(r.about)}`), win: true },
    { label: `🔍 Herkesi en iyi tanıyan (%${knowers[0]!.percent})`, names: knowers.filter((k) => k.percent === knowers[0]!.percent).map((k) => name(k.id)), win: true },
    { label: `🕵️ En gizemli (%${lowest.percent} bilindi)`, names: known.filter((k) => k.percent === lowest.percent).map((k) => name(k.id)) },
    ...knowers.map((k) => ({
      label: name(k.id),
      names: rows.filter((r) => r.by === k.id).sort((a, b) => b.percent - a.percent).map((r) => `${name(r.about)} %${r.percent}`),
    })),
  ];
}

/** Sıradaki sorunun kişisi partide değilse atlar; soru kalmadıysa sonuca geçer. */
function goTo(ctx: Ctx, data: Data, index: number) {
  while (index < data.turns.length && ctx.state.players[data.turns[index]!.subject]?.status !== 'active') index++;
  data.answers = {};
  if (index < data.turns.length) {
    data.at = index;
    data.phase = 'ask';
    ctx.state.game!.round = index + 1;
    return;
  }
  data.phase = 'result';
  const [best] = resultLines(ctx.state, data);
  if (best) log(ctx, 'know', `${best.label}: ${best.names.join(', ')}`, true);
}

export const know: GameModule<Data> = {
  async start(ctx) {
    const questions = ctx.knowQuestions?.() ?? BASE_LIBRARY.know;
    const pool = [...questions];
    const take = () => {
      if (!pool.length) pool.push(...questions);
      return pool.splice(Math.floor(ctx.rng() * pool.length), 1)[0]!;
    };
    // Sırayla herkesten birer soru: aynı kişi art arda üç kez sorulmaz.
    const turns = Array.from({ length: PER_PLAYER }, () => activePlayers(ctx.state).map((p) => ({ subject: p.id, ...take() }))).flat();
    return { turns, at: 0, phase: 'ask', answers: {}, stats: {} };
  },
  act(ctx, data, id, value) {
    if (data.phase !== 'ask' || !data.turns[data.at]!.options.includes(value)) return;
    data.answers[id] = value;
    if (allAnswered(ctx, data)) reveal(ctx, data);
  },
  async next(ctx, data, id) {
    if (!isGm(ctx.state, id)) return true;
    if (data.phase === 'result') return false;
    if (data.phase === 'ask') reveal(ctx, data);
    else goTo(ctx, data, data.at + 1);
    return true;
  },
  askState: (_s, data) =>
    data.phase === 'ask' ? (data.turns[data.at]!.own ? 'asking' : 'open') : data.phase === 'reveal' && data.at + 1 < data.turns.length ? 'open' : undefined,
  askPlayers(ctx, data) {
    if (data.phase === 'reveal') goTo(ctx, data, data.at + 1);
    if (data.phase !== 'ask') return;
    data.answers = {};
    Object.assign(data.turns[data.at]!, OWN);
  },
  auto: (data) => data.phase === 'reveal',
  gone(ctx, data, id) {
    delete data.answers[id];
    if (data.phase !== 'ask') return;
    if (data.turns[data.at]!.subject === id) goTo(ctx, data, data.at + 1);
    else if (allAnswered(ctx, data)) reveal(ctx, data);
  },
  // Aralık: herkes hakkında birer soru.
  checkpoint: (state, data, round) => data.phase === 'reveal' && round % activePlayers(state).length === 0,
  pub(state, data) {
    if (data.phase === 'result') {
      return { phase: 'result', reveal: { title: 'Kim kimi ne kadar tanıyor?', lines: resultLines(state, data) } };
    }
    const turn = data.turns[data.at]!;
    const players = activePlayers(state);
    const truth = data.answers[turn.subject];
    const guessed = (hit: boolean) =>
      players.filter((p) => p.id !== turn.subject && data.answers[p.id] !== undefined && (data.answers[p.id] === truth) === hit).map((p) => p.name);
    return {
      phase: data.phase,
      subjectId: turn.subject,
      title: `🎯 Soru ${nameOf(state, turn.subject)} hakkında`,
      prompt: turn.q,
      choices: data.phase === 'ask' && !turn.own ? turn.options : undefined,
      progress: { done: players.filter((p) => data.answers[p.id] !== undefined).length, total: players.length },
      answered: data.phase === 'ask' ? players.filter((p) => data.answers[p.id] !== undefined).map((p) => p.id) : undefined,
      reveal:
        data.phase !== 'reveal'
          ? undefined
          : truth === undefined
            ? { title: `${nameOf(state, turn.subject)} cevaplamadı; soru sayılmadı.`, lines: [] }
            : {
                title: `${nameOf(state, turn.subject)}: “${truth}”`,
                lines: [
                  { label: '✅ Bilenler', names: guessed(true), win: true },
                  { label: '❌ Bilemeyenler', names: guessed(false) },
                ],
              },
    };
  },
  priv(state, data, id) {
    if (data.phase === 'result') {
      const about = pairs(state, data).filter((r) => r.about === id).sort((a, b) => b.percent - a.percent);
      return { info: about.length ? [`Seni en iyi tanıyan: ${nameOf(state, about[0]!.by)} (%${about[0]!.percent})`] : [] };
    }
    if (data.phase !== 'ask') return {};
    const turn = data.turns[data.at]!;
    return {
      action: {
        command: 'act',
        title: turn.subject === id ? 'Bu soru senin hakkında: doğrusunu seç' : `Sence ${nameOf(state, turn.subject)} hangisini seçer?`,
        options: turn.options.map((o) => ({ value: o, label: o })),
        selected: data.answers[id],
      },
    };
  },
};

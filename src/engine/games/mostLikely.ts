import type { Question } from '../../types';
import { askPlayers, parseScore, scoreAction, scored } from '../custom';
import type { GameModule } from '../engine';
import { activePlayers, bump, give, isGm, log, nameOf } from '../helpers';
import type { Ctx, HostState } from '../state';

interface Data {
  q: Question;
  /** 'score': soruyu oyuncular belirliyor, GM çarpanı girecek. */
  phase: 'score' | 'vote' | 'reveal';
  votes: Record<string, string>;
}

function tally(state: HostState, data: Data) {
  return activePlayers(state)
    .map((p) => ({ id: p.id, voters: Object.keys(data.votes).filter((v) => data.votes[v] === p.id) }))
    .filter((r) => r.voters.length)
    .sort((a, b) => b.voters.length - a.voters.length);
}

function reveal(ctx: Ctx, data: Data) {
  data.phase = 'reveal';
  const rows = tally(ctx.state, data);
  const top = rows[0]?.voters.length ?? 0;
  const winners = rows.filter((r) => r.voters.length === top);
  // Herkes farklı kişiye oy verdiyse çoğunluk yoktur.
  if (top > 1) winners.forEach((w) => w.voters.forEach((v) => give(ctx, v, 'most_likely', data.q.x)));
  rows.forEach((r) => bump(ctx, r.id, 'voted', r.voters.length));
  if (!top) return;
  const names = winners.map((w) => nameOf(ctx.state, w.id)).join(', ');
  log(ctx, 'most_likely', `“${data.q.text}” → ${names} (${top} oy)`, top > 1);
}

const allVoted = (ctx: Ctx, data: Data) => activePlayers(ctx.state).every((p) => data.votes[p.id]);

export const mostLikely: GameModule<Data> = {
  async start(ctx) {
    return { q: await ctx.draw('most_likely'), phase: 'vote', votes: {} };
  },
  act(ctx, data, id, value) {
    if (data.phase === 'score') {
      const x = parseScore(value);
      if (isGm(ctx.state, id) && x !== null) Object.assign(data, { q: scored(data.q, x), phase: 'vote' });
      return;
    }
    if (data.phase !== 'vote' || ctx.state.players[value]?.status !== 'active') return;
    data.votes[id] = value;
    if (allVoted(ctx, data)) reveal(ctx, data);
  },
  async next(ctx, data, id) {
    if (!isGm(ctx.state, id)) return true;
    if (data.phase === 'vote') reveal(ctx, data);
    else {
      // Oyuncu sorusu atlanırsa yerine havuzdan soru gelir.
      if (data.phase === 'reveal') ctx.state.game!.round++;
      Object.assign(data, { q: await ctx.draw('most_likely'), phase: 'vote', votes: {} });
    }
    return true;
  },
  askState: (_s, data) => (data.q.custom && data.phase !== 'reveal' ? 'asking' : 'open'),
  askPlayers(ctx, data) {
    if (data.phase === 'reveal') ctx.state.game!.round++;
    Object.assign(data, { q: askPlayers('“En çok kim…?” sorusunu'), phase: 'score', votes: {} });
  },
  auto: (data) => data.phase === 'reveal',
  gone(ctx, data, id) {
    delete data.votes[id];
    for (const [voter, target] of Object.entries(data.votes)) if (target === id) delete data.votes[voter];
    if (data.phase === 'vote' && allVoted(ctx, data)) reveal(ctx, data);
  },
  // Aralık: 5 soru.
  checkpoint: (_s, data, round) => data.phase === 'reveal' && round % 5 === 0,
  pub(state, data) {
    const players = activePlayers(state);
    const rows = data.phase === 'reveal' ? tally(state, data) : [];
    return {
      phase: data.phase,
      prompt: data.q.text,
      source: data.q.source,
      x: data.q.x || undefined,
      progress: data.phase === 'score' ? undefined : { done: players.filter((p) => data.votes[p.id]).length, total: players.length },
      answered: data.phase === 'vote' ? players.filter((p) => data.votes[p.id]).map((p) => p.id) : undefined,
      reveal:
        data.phase === 'reveal'
          ? {
              title: 'İfşa!',
              lines: rows.map((r) => ({
                label: `${nameOf(state, r.id)} · ${r.voters.length} oy`,
                names: r.voters.map((v) => nameOf(state, v)),
                win: r.voters.length === rows[0]!.voters.length,
              })),
            }
          : undefined,
    };
  },
  priv(state, data, id) {
    if (data.phase === 'score') return isGm(state, id) ? { action: scoreAction() } : {};
    if (data.phase !== 'vote') return {};
    return {
      action: {
        command: 'act',
        title: 'Oyunu ver',
        options: activePlayers(state).map((p) => ({ value: p.id, label: p.name })),
        selected: data.votes[id],
      },
    };
  },
};

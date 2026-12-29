// Kim kendine benziyor?: herkes, karakteri gerçeğine en çok benzeyen kişiye oy verir (kendine veremez).
import type { GameModule } from '../engine';
import { activePlayers, give, isGm, log, nameOf } from '../helpers';
import type { Ctx, HostState } from '../state';

interface Data {
  phase: 'vote' | 'reveal';
  votes: Record<string, string>;
}

/** Karakteri olanlar yarışır; herkes oy verir. */
const entrants = (state: HostState) => activePlayers(state).filter((p) => p.avatar);
const voters = (state: HostState) => activePlayers(state).filter((p) => entrants(state).some((e) => e.id !== p.id));

function tally(state: HostState, data: Data) {
  return entrants(state)
    .map((p) => ({ id: p.id, voters: Object.keys(data.votes).filter((v) => data.votes[v] === p.id) }))
    .sort((a, b) => b.voters.length - a.voters.length);
}

function reveal(ctx: Ctx, data: Data) {
  data.phase = 'reveal';
  const rows = tally(ctx.state, data);
  const top = rows[0]?.voters.length ?? 0;
  if (!top) return;
  const winners = rows.filter((r) => r.voters.length === top);
  winners.forEach((w) => give(ctx, w.id, 'lookalike', 1));
  log(ctx, 'lookalike', `Kendine en çok benzeyen: ${winners.map((w) => nameOf(ctx.state, w.id)).join(', ')} (${top} oy)`, true);
}

const allVoted = (ctx: Ctx, data: Data) => voters(ctx.state).every((p) => data.votes[p.id]);

export const lookalike: GameModule<Data> = {
  async start() {
    return { phase: 'vote', votes: {} };
  },
  act(ctx, data, id, value) {
    if (data.phase !== 'vote' || value === id || !entrants(ctx.state).some((p) => p.id === value)) return;
    data.votes[id] = value;
    if (allVoted(ctx, data)) reveal(ctx, data);
  },
  async next(ctx, data, id) {
    if (!isGm(ctx.state, id)) return true;
    if (data.phase === 'reveal') return false;
    reveal(ctx, data);
    return true;
  },
  auto: (data) => data.phase === 'reveal',
  gone(ctx, data, id) {
    delete data.votes[id];
    for (const [voter, target] of Object.entries(data.votes)) if (target === id) delete data.votes[voter];
    if (data.phase === 'vote' && allVoted(ctx, data)) reveal(ctx, data);
  },
  // Aralık: tek oylama.
  checkpoint: (_s, data) => data.phase === 'reveal',
  pub(state, data) {
    const rows = data.phase === 'reveal' ? tally(state, data) : [];
    const top = rows[0]?.voters.length ?? 0;
    return {
      phase: data.phase,
      prompt: entrants(state).length < 2 ? 'Oylama için en az iki karakter gerekli.' : 'Kimin karakteri kendisine en çok benziyor?',
      progress: { done: voters(state).filter((p) => data.votes[p.id]).length, total: voters(state).length },
      answered: data.phase === 'reveal' ? undefined : voters(state).filter((p) => data.votes[p.id]).map((p) => p.id),
      reveal:
        data.phase === 'reveal'
          ? {
              title: 'Aynadaki sonuçlar',
              lines: rows.map((r) => ({ label: `${nameOf(state, r.id)} · ${r.voters.length} oy`, names: r.voters.map((v) => nameOf(state, v)), win: top > 0 && r.voters.length === top })),
            }
          : undefined,
    };
  },
  priv(state, data, id) {
    if (data.phase !== 'vote') return {};
    const others = entrants(state).filter((p) => p.id !== id);
    return others.length
      ? { action: { command: 'act', title: 'En çok kendine benzeyen kim?', options: others.map((p) => ({ value: p.id, label: p.name, avatar: p.avatar })), selected: data.votes[id] } }
      : {};
  },
};

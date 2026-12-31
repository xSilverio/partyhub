// Final: oyun kırılımları -> düello -> Gemini işaretli tam Timeline -> Podyum.
import { awards } from './awards';
import { activePlayers, isGm } from './helpers';
import type { Extension } from './engine';
import type { HostState } from './state';
import type { ScoreKey, TimelineEvent } from '../types';
import type { PublicFinal } from './views';

export const FINAL_STEPS = 5;
const GROUP: ScoreKey[] = ['know', 'nhie', 'truth_or_dare', 'most_likely', 'vampire', 'lookalike', 'whowrote', 'taboo', 'wavelength', 'charades', 'twotruths', 'estate'];
const TIMELINE_MAX = 300;

/** AI yoksa: oyun sırasında işaretlenmiş anlar. */
export const fallbackHighlights = (events: TimelineEvent[]) => events.flatMap((e, i) => (e.highlight ? [i] : [])).slice(-8);

function build(state: HostState): PublicFinal {
  const players = Object.values(state.players).filter((p) => p.status !== 'kicked');
  const rows = (key: ScoreKey) =>
    players
      .map((p) => ({ name: p.name, points: p.breakdown[key] ?? 0 }))
      .filter((r) => r.points > 0)
      .sort((a, b) => b.points - a.points);
  const marked = new Set(state.final!.highlights);
  return {
    step: state.final!.step,
    ai: state.final!.ai,
    breakdowns: GROUP.map((game) => ({ game, rows: rows(game) })).filter((b) => b.rows.length),
    duels: rows('duel'),
    awards: awards(players),
    timeline: state.timeline.slice(-TIMELINE_MAX).map((e, i) => ({ at: e.at, type: e.type, text: e.text, highlight: marked.has(i) })),
    podium: activePlayers(state)
      .map((p) => ({ name: p.name, score: p.score }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3),
  };
}

export const finalExtension: Extension = {
  async command(ctx, cmd) {
    const { state } = ctx;
    if (!['final_start', 'final_next', 'new_party'].includes(cmd.type)) return false;
    if (!isGm(state, cmd.playerId)) return true;
    if (cmd.type === 'final_start' && !state.final && !state.game) {
      const events = state.timeline.slice(-TIMELINE_MAX);
      let highlights: number[] | null = null;
      try {
        highlights = (await ctx.pickHighlights?.(events.map((e) => e.text))) ?? null;
        highlights = highlights?.filter((i) => Number.isInteger(i) && i >= 0 && i < events.length) ?? null;
      } catch (e) {
        console.warn('[ai]', e);
      }
      const ai = !!highlights?.length;
      state.final = { step: 0, highlights: ai ? highlights! : fallbackHighlights(events), ai };
      state.summary = null;
      state.ices = [];
      state.duels = state.duels.filter((d) => d.status === 'done');
    } else if (cmd.type === 'final_next' && state.final) {
      state.final.step = Math.min(FINAL_STEPS - 1, state.final.step + 1);
    } else if (cmd.type === 'new_party' && state.final) {
      Object.assign(state, { final: null, game: null, summary: null, duels: [], timeline: [], awards: [], penalties: [] });
      for (const p of Object.values(state.players)) Object.assign(p, { score: 0, breakdown: {}, stats: {} });
    }
    return true;
  },
  pub(state, view) {
    if (state.final) view.final = build(state);
  },
};

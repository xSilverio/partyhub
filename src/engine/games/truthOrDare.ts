import type { Question, TodKind } from '../../types';
import type { GameModule } from '../engine';
import { activePlayers, give, isGm, log, nameOf } from '../helpers';
import type { Ctx } from '../state';

interface Data {
  phase: 'choose' | 'perform' | 'result';
  activeId: string;
  /** Sıra, katılış anına göre döner. */
  activeJoined: number;
  kind: TodKind | null;
  q: Question | null;
  done: boolean;
}

function turnAfter(ctx: Ctx, joinedAt: number): Data {
  const players = activePlayers(ctx.state);
  const p = players.find((x) => x.joinedAt > joinedAt) ?? players[0]!;
  return { phase: 'choose', activeId: p?.id ?? '', activeJoined: p?.joinedAt ?? 0, kind: null, q: null, done: false };
}

function finish(ctx: Ctx, data: Data, done: boolean) {
  data.phase = 'result';
  data.done = done;
  if (done) give(ctx, data.activeId, 'truth_or_dare', data.q?.x);
  const what = data.kind === 'truth' ? 'Doğruluk' : 'Cesaret';
  const name = nameOf(ctx.state, data.activeId);
  log(ctx, 'truth_or_dare', `${name} ${done ? 'tamamladı' : 'pas geçti'} (${what}): “${data.q?.text}”`, done && data.kind === 'dare');
}

export const truthOrDare: GameModule<Data> = {
  async start(ctx) {
    return turnAfter(ctx, -1);
  },
  async act(ctx, data, id, value) {
    if (id !== data.activeId) return;
    if (data.phase === 'choose' && (value === 'truth' || value === 'dare')) {
      data.kind = value;
      data.q = await ctx.draw('truth_or_dare', value);
      data.phase = 'perform';
    } else if (data.phase === 'perform' && (value === 'done' || value === 'pass')) {
      finish(ctx, data, value === 'done');
    }
  },
  async next(ctx, data, id) {
    const allowed = isGm(ctx.state, id) || (id === data.activeId && data.phase === 'result');
    if (!allowed) return true;
    if (data.phase === 'perform') finish(ctx, data, false);
    Object.assign(data, turnAfter(ctx, data.activeJoined));
    ctx.state.game!.round++;
    return true;
  },
  gone(ctx, data, id) {
    if (id === data.activeId) Object.assign(data, turnAfter(ctx, data.activeJoined));
  },
  pub(state, data) {
    const name = nameOf(state, data.activeId);
    return {
      phase: data.phase,
      activeId: data.activeId,
      title:
        data.phase === 'choose' ? `${name} seçiyor…`
        : data.phase === 'perform' ? `${name} · ${data.kind === 'truth' ? '🗣️ Doğruluk' : '🔥 Cesaret'}`
        : `${name} ${data.done ? 'tamamladı ✅' : 'pas geçti ⏭️'}`,
      prompt: data.q?.text,
      source: data.q?.source,
      x: data.q?.x,
    };
  },
  priv(_, data, id) {
    if (id !== data.activeId || data.phase === 'result') return {};
    return {
      action:
        data.phase === 'choose'
          ? { command: 'act', title: 'Sıra sende!', options: [{ value: 'truth', label: 'Doğruluk', icon: '🗣️' }, { value: 'dare', label: 'Cesaret', icon: '🔥' }] }
          : { command: 'act', title: 'Bitince işaretle', options: [{ value: 'done', label: 'Yaptım', icon: '✅' }, { value: 'pass', label: 'Pas', icon: '⏭️' }] },
    };
  },
};

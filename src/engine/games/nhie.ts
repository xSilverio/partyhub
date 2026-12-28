import type { Question } from '../../types';
import type { GameModule } from '../engine';
import { activePlayers, give, isGm, log, nameOf } from '../helpers';
import type { Ctx } from '../state';

interface Data {
  q: Question;
  phase: 'answer' | 'reveal';
  answers: Record<string, 'yes' | 'no'>;
}

function reveal(ctx: Ctx, data: Data) {
  data.phase = 'reveal';
  const yes = Object.keys(data.answers).filter((id) => data.answers[id] === 'yes');
  yes.forEach((id) => give(ctx, id, 'nhie', data.q.x));
  const who = yes.map((id) => nameOf(ctx.state, id)).join(', ') || 'kimse';
  log(ctx, 'nhie', `“${data.q.text}” — Yapmış olan: ${who}.`, yes.length === 1);
}

const allAnswered = (ctx: Ctx, data: Data) => activePlayers(ctx.state).every((p) => data.answers[p.id]);

export const nhie: GameModule<Data> = {
  async start(ctx) {
    return { q: await ctx.draw('nhie'), phase: 'answer', answers: {} };
  },
  act(ctx, data, id, value) {
    if (data.phase !== 'answer' || (value !== 'yes' && value !== 'no')) return;
    data.answers[id] = value;
    if (allAnswered(ctx, data)) reveal(ctx, data);
  },
  async next(ctx, data, id) {
    if (!isGm(ctx.state, id)) return true;
    if (data.phase === 'answer') reveal(ctx, data);
    else {
      Object.assign(data, { q: await ctx.draw('nhie'), phase: 'answer', answers: {} });
      ctx.state.game!.round++;
    }
    return true;
  },
  gone(ctx, data, id) {
    delete data.answers[id];
    if (data.phase === 'answer' && allAnswered(ctx, data)) reveal(ctx, data);
  },
  pub(state, data) {
    const players = activePlayers(state);
    const names = (v: string) => players.filter((p) => data.answers[p.id] === v).map((p) => p.name);
    return {
      phase: data.phase,
      prompt: data.q.text,
      source: data.q.source,
      x: data.q.x,
      progress: { done: players.filter((p) => data.answers[p.id]).length, total: players.length },
      reveal:
        data.phase === 'reveal'
          ? { title: 'İtiraflar', lines: [{ label: '🙋 Yaptım', names: names('yes'), win: true }, { label: '🙅 Yapmadım', names: names('no') }] }
          : undefined,
    };
  },
  priv(_, data, id) {
    if (data.phase !== 'answer') return {};
    return {
      action: {
        command: 'act',
        title: 'Sen yaptın mı?',
        options: [{ value: 'yes', label: 'Yaptım', icon: '🙋' }, { value: 'no', label: 'Yapmadım', icon: '🙅' }],
        selected: data.answers[id],
      },
    };
  },
};

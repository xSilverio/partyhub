import type { Question } from '../../types';
import { drawOrAsk, parseScore, playersQuestion, scoreAction, scored } from '../custom';
import type { GameModule } from '../engine';
import { activePlayers, bump, give, isGm, log, nameOf } from '../helpers';
import type { Ctx } from '../state';

interface Data {
  q: Question;
  phase: 'score' | 'answer' | 'reveal';
  answers: Record<string, 'yes' | 'no'>;
}

function reveal(ctx: Ctx, data: Data) {
  data.phase = 'reveal';
  const yes = Object.keys(data.answers).filter((id) => data.answers[id] === 'yes');
  yes.forEach((id) => (give(ctx, id, 'nhie', data.q.x), bump(ctx, id, 'confessed')));
  const who = yes.map((id) => nameOf(ctx.state, id)).join(', ') || 'kimse';
  log(ctx, 'nhie', `“${data.q.text}” — Yapmış olan: ${who}.`, yes.length === 1);
}

/** Oyuncu sorusunda önce GM çarpanı girer. */
const round = (q: Question): Data => ({ q, phase: q.custom ? 'score' : 'answer', answers: {} });

const allAnswered = (ctx: Ctx, data: Data) => activePlayers(ctx.state).every((p) => data.answers[p.id]);

export const nhie: GameModule<Data> = {
  async start(ctx) {
    return round(await drawOrAsk(ctx, 'nhie'));
  },
  act(ctx, data, id, value) {
    if (data.phase === 'score') {
      const x = parseScore(value);
      if (isGm(ctx.state, id) && x !== null) Object.assign(data, { q: scored(data.q, x), phase: 'answer' });
      return;
    }
    if (data.phase !== 'answer' || (value !== 'yes' && value !== 'no')) return;
    data.answers[id] = value;
    if (allAnswered(ctx, data)) reveal(ctx, data);
  },
  async next(ctx, data, id) {
    if (!isGm(ctx.state, id)) return true;
    if (data.phase === 'answer') reveal(ctx, data);
    else {
      // Oyuncu sorusu atlanırsa yerine havuzdan soru gelir.
      Object.assign(data, round(data.phase === 'score' ? await ctx.draw('nhie') : await drawOrAsk(ctx, 'nhie')));
      ctx.state.game!.round++;
    }
    return true;
  },
  askState: (_s, data) => (data.q.custom && data.phase !== 'reveal' ? 'asking' : 'open'),
  askPlayers(ctx, data) {
    if (data.phase === 'reveal') ctx.state.game!.round++;
    Object.assign(data, round(playersQuestion()));
  },
  auto: (data) => data.phase === 'reveal',
  gone(ctx, data, id) {
    delete data.answers[id];
    if (data.phase === 'answer' && allAnswered(ctx, data)) reveal(ctx, data);
  },
  // Aralık: 5 soru.
  checkpoint: (_s, data, round) => data.phase === 'reveal' && round % 5 === 0,
  pub(state, data) {
    const players = activePlayers(state);
    const names = (v: string) => players.filter((p) => data.answers[p.id] === v).map((p) => p.name);
    return {
      phase: data.phase,
      prompt: data.q.text,
      source: data.q.source,
      x: data.q.x || undefined,
      progress: data.phase === 'score' ? undefined : { done: players.filter((p) => data.answers[p.id]).length, total: players.length },
      answered: data.phase === 'answer' ? players.filter((p) => data.answers[p.id]).map((p) => p.id) : undefined,
      reveal:
        data.phase === 'reveal'
          ? { title: 'İtiraflar', lines: [{ label: '🙋 Yaptım', names: names('yes'), win: true }, { label: '🙅 Yapmadım', names: names('no') }] }
          : undefined,
    };
  },
  priv(state, data, id) {
    if (data.phase === 'score') return isGm(state, id) ? { action: scoreAction() } : {};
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

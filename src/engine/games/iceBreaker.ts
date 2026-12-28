// Puansız tanışma turu; herhangi bir telefondan başlatılır.
import type { Question } from '../../types';
import type { GameModule } from '../engine';

export const iceBreaker: GameModule<{ q: Question }> = {
  minPlayers: 1,
  anyoneStarts: true,
  async start(ctx) {
    return { q: await ctx.draw('ice_breaker') };
  },
  act() {},
  async next(ctx, data) {
    data.q = await ctx.draw('ice_breaker');
    ctx.state.game!.round++;
    return true;
  },
  pub: (_, data) => ({ phase: 'talk', prompt: data.q.text, source: data.q.source }),
  priv: () => ({}),
};

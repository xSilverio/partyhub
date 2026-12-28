// Ice Breaker: iki kişilik, puansız sohbet oturumları. Aynı anda birden çok ikili olabilir.
// Soru yalnızca o ikilinin telefonlarında görünür; herkese açık görünümde sadece isimler vardır.
import { randomToken } from '../net/ids';
import type { Extension } from './engine';
import { log, nameOf } from './helpers';
import type { HostState, IceSession } from './state';

const sessions = (s: HostState) => s.ices ?? [];
const find = (s: HostState, id: string) => sessions(s).find((x) => x.a === id || x.b === id);
const without = (s: HostState, gone?: IceSession) => (s.ices = sessions(s).filter((x) => x !== gone));

export const iceBreakerExtension: Extension = {
  async command(ctx, cmd) {
    const { state } = ctx;
    const id = cmd.playerId;
    const value = String(cmd.payload.value ?? '');
    if (cmd.type === 'ice_start') {
      const free = (pid: string) => state.players[pid]?.status === 'active' && !find(state, pid);
      if (!state.final && id !== value && free(id) && free(value)) {
        const q = await ctx.draw('ice_breaker');
        state.ices = [...sessions(state), { id: randomToken(4), a: id, b: value, q: q.text, round: 1 }];
        log(ctx, 'ice_breaker', `${nameOf(state, id)} ve ${nameOf(state, value)} Ice Breaker başlattı.`);
      }
      return true;
    }
    if (cmd.type === 'ice_next') {
      const s = find(state, id);
      // Tur numarası eşleşmeli: iki kişi aynı anda basınca iki soru atlanmasın.
      if (s && String(s.round) === value) {
        s.q = (await ctx.draw('ice_breaker')).text;
        s.round++;
      }
      return true;
    }
    if (cmd.type === 'ice_end') {
      without(state, find(state, id));
      return true;
    }
    return false;
  },
  gone(ctx, id) {
    without(ctx.state, find(ctx.state, id));
  },
  pub(state, view) {
    view.ices = sessions(state).map(({ id, a, b }) => ({ id, a, b }));
  },
  priv(state, id, view) {
    const s = find(state, id);
    if (s) view.ice = { partner: nameOf(state, s.a === id ? s.b : s.a), question: s.q, round: s.round };
  },
};

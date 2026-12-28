// Ice Breaker: iki kişilik, puansız sohbet oturumları. Aynı anda birden çok ikili olabilir.
// Oturum istekle başlar; karşı taraf kabul edene kadar soru çekilmez.
// Soru yalnızca o ikilinin telefonlarında görünür; herkese açık görünümde sadece isimler vardır.
import { randomToken } from '../net/ids';
import type { Extension } from './engine';
import { log, nameOf } from './helpers';
import type { HostState, IceSession } from './state';

const INVITE_MS = 60000;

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
        state.ices = [...sessions(state), { id: randomToken(4), a: id, b: value, q: '', round: 1, pending: true, at: ctx.now }];
      }
      return true;
    }
    if (cmd.type === 'ice_respond') {
      const s = find(state, id);
      if (s?.pending && value === 'accept' && s.b === id) {
        s.q = (await ctx.draw('ice_breaker')).text;
        delete s.pending;
        log(ctx, 'ice_breaker', `${nameOf(state, s.a)} ve ${nameOf(state, s.b)} Ice Breaker başlattı.`);
      } else if (s?.pending && value === 'decline') without(state, s);
      return true;
    }
    if (cmd.type === 'ice_next') {
      const s = find(state, id);
      // Tur numarası eşleşmeli: iki kişi aynı anda basınca iki soru atlanmasın.
      if (s && !s.pending && String(s.round) === value) {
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
  tick(ctx) {
    ctx.state.ices = sessions(ctx.state).filter((s) => !s.pending || ctx.now - (s.at ?? 0) < INVITE_MS);
  },
  gone(ctx, id) {
    without(ctx.state, find(ctx.state, id));
  },
  pub(state, view) {
    view.ices = sessions(state).map(({ id, a, b, pending }) => ({ id, a, b, ...(pending ? { pending } : {}) }));
  },
  priv(state, id, view) {
    const s = find(state, id);
    if (!s) return;
    const partner = nameOf(state, s.a === id ? s.b : s.a);
    if (!s.pending) view.ice = { partner, question: s.q, round: s.round };
    else {
      view.iceInvite =
        s.b === id
          ? { action: { command: 'ice_respond', title: `🧊 ${partner} seninle Ice Breaker oynamak istiyor`, options: [{ value: 'decline', label: 'Reddet', icon: '🙅' }, { value: 'accept', label: 'Kabul', icon: '🧊' }] } }
          : { action: { command: 'ice_respond', title: `🧊 ${partner} bekleniyor…`, options: [{ value: 'decline', label: 'Vazgeç', icon: '✖️' }] } };
    }
  },
};

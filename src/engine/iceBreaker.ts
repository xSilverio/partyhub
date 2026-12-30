// Ice Breaker: iki kişilik, puansız sohbet oturumları. Aynı anda birden çok ikili olabilir.
// Oturum istekle başlar; karşı taraf kabul edene kadar soru çekilmez.
// Soru yalnızca o ikilinin telefonlarında görünür; herkese açık görünümde sadece isimler vardır.
import { GAMES } from '../games';
import { randomToken } from '../net/ids';
import type { Extension } from './engine';
import { activePlayers, bondKey, bondOf, isGm, log, nameOf, toggleLevel } from './helpers';
import { isMatchMode, matchPairs, pickPartner } from './iceMatch';
import type { Ctx, HostState, IceSession } from './state';

const INVITE_MS = 60000;

const sessions = (s: HostState) => s.ices ?? [];
const find = (s: HostState, id: string) => sessions(s).find((x) => x.a === id || x.b === id);
const without = (s: HostState, gone?: IceSession) => (s.ices = sessions(s).filter((x) => x !== gone));
const isFree = (s: HostState, id: string) => s.players[id]?.status === 'active' && !find(s, id);
const invite = (ctx: Ctx, a: string, b: string) => {
  ctx.state.ices = [...sessions(ctx.state), { id: randomToken(4), a, b, q: '', round: 1, pending: true, at: ctx.now }];
};

const levels = (ctx: Ctx, s: IceSession) => s.difficulties ?? ctx.state.difficulties;
const ask = async (ctx: Ctx, s: IceSession) => (await ctx.draw('ice_breaker', undefined, levels(ctx, s))).text;

/** İlk soruyu çekip oturumu açar. */
async function begin(ctx: Ctx, s: IceSession) {
  s.difficulties = ctx.state.difficulties;
  s.q = await ask(ctx, s);
  delete s.pending;
  bondOf(ctx.state, s.a, s.b).met++;
  log(ctx, 'ice_breaker', `${nameOf(ctx.state, s.a)} ve ${nameOf(ctx.state, s.b)} ${GAMES.ice_breaker.short} başlattı.`);
}

export const iceBreakerExtension: Extension = {
  async command(ctx, cmd) {
    const { state } = ctx;
    const id = cmd.playerId;
    const value = String(cmd.payload.value ?? '');
    if (cmd.type === 'ice_start') {
      if (!state.final && id !== value && isFree(state, id) && isFree(state, value)) invite(ctx, id, value);
      return true;
    }
    if (cmd.type === 'ice_match') {
      if (state.final || !isMatchMode(value) || !isFree(state, id)) return true;
      const others = activePlayers(state).map((p) => p.id).filter((x) => x !== id && isFree(state, x));
      const partner = pickPartner(ctx, id, others, value);
      if (partner) invite(ctx, id, partner);
      else state.notice = 'Şu an eşleşecek boşta oyuncu yok.';
      return true;
    }
    if (cmd.type === 'ice_match_all') {
      if (state.final || !isMatchMode(value) || !isGm(state, id)) return true;
      // Süren ikililer biter; herkes yeniden eşleşir. Aynı eşe denk gelmemek için önceki eşler cezalıdır.
      const before = new Set(sessions(state).filter((s) => !s.pending).map((s) => bondKey(s.a, s.b)));
      state.ices = [];
      const { pairs, left } = matchPairs(ctx, activePlayers(state).map((p) => p.id), value, before);
      for (const [a, b] of pairs) {
        const s: IceSession = { id: randomToken(4), a, b, q: '', round: 1 };
        state.ices = [...sessions(state), s];
        await begin(ctx, s);
      }
      if (left) state.notice = `${nameOf(state, left)} bu turda eşsiz kaldı.`;
      return true;
    }
    if (cmd.type === 'ice_end_all') {
      if (isGm(state, id)) state.ices = [];
      return true;
    }
    if (cmd.type === 'ice_respond') {
      const s = find(state, id);
      if (s?.pending && value === 'accept' && s.b === id) await begin(ctx, s);
      else if (s?.pending && value === 'decline') without(state, s);
      return true;
    }
    if (cmd.type === 'ice_next') {
      const s = find(state, id);
      // Tur numarası eşleşmeli: iki kişi aynı anda basınca iki soru atlanmasın.
      if (s && !s.pending && String(s.round) === value) {
        s.q = await ask(ctx, s);
        s.round++;
      }
      return true;
    }
    if (cmd.type === 'ice_difficulty') {
      // Sohbetteki iki kişi de değiştirebilir; öteki sohbetler ve süren oyun etkilenmez. Sıradaki sorudan itibaren geçerlidir.
      const s = find(state, id);
      if (s && !s.pending) s.difficulties = toggleLevel(levels(ctx, s), value);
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
    if (!s.pending) view.ice = { partner, question: s.q, round: s.round, difficulties: s.difficulties ?? state.difficulties };
    else {
      view.iceInvite =
        s.b === id
          ? { action: { command: 'ice_respond', title: `🧊 ${partner} seninle ${GAMES.ice_breaker.short} oynamak istiyor`, options: [{ value: 'decline', label: 'Reddet', icon: '🙅' }, { value: 'accept', label: 'Kabul', icon: '🧊' }] } }
          : { action: { command: 'ice_respond', title: `🧊 ${partner} bekleniyor…`, options: [{ value: 'decline', label: 'Vazgeç', icon: '✖️' }] } };
    }
  },
};

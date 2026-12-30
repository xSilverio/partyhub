// Düello: taş-kağıt-makas. Grup oyunlarından bağımsız yürür.
import { GAMES } from '../games';
import { randomToken } from '../net/ids';
import type { Extension } from './engine';
import { bump, give, log, nameOf } from './helpers';
import { DUEL_INTERVAL, penalizeExtremes } from './penalty';
import { levelMultiplier } from '../score';
import type { Ctx, Duel } from './state';

const TIMEOUT_MS = 60000;
const RESULT_MS = 15000;
const PICKS = [
  { value: 'rock', label: 'Taş', icon: '🪨' },
  { value: 'paper', label: 'Kağıt', icon: '📄' },
  { value: 'scissors', label: 'Makas', icon: '✂️' },
];
const BEATS: Record<string, string> = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

const involves = (d: Duel, id: string) => d.a === id || d.b === id;

function resolve(ctx: Ctx, d: Duel) {
  const a = d.picks[d.a]!;
  const b = d.picks[d.b]!;
  d.status = 'done';
  d.at = ctx.now;
  d.winnerId = a === b ? null : BEATS[a] === b ? d.a : d.b;
  if (d.winnerId) {
    give(ctx, d.winnerId, 'duel', levelMultiplier(ctx.state.difficulties));
    bump(ctx, d.winnerId, 'dueled');
  }
  const run = (ctx.state.duelRun ??= { played: 0, net: {} });
  for (const id of [d.a, d.b]) run.net[id] = (run.net[id] ?? 0) + (d.winnerId === id ? 1 : d.winnerId ? -1 : 0);
  if (++run.played >= DUEL_INTERVAL) {
    penalizeExtremes(ctx, run.net);
    delete ctx.state.duelRun;
  }
  const names = `${nameOf(ctx.state, d.a)} vs ${nameOf(ctx.state, d.b)}`;
  log(ctx, 'duel', `${GAMES.duel.short} ${names}: ${d.winnerId ? `${nameOf(ctx.state, d.winnerId)} kazandı` : 'berabere'}.`, !!d.winnerId);
}

export const duelExtension: Extension = {
  command(ctx, cmd) {
    const { state } = ctx;
    const id = cmd.playerId;
    const value = String(cmd.payload.value ?? '');
    const open = (pid: string) => state.duels.find((d) => d.status !== 'done' && involves(d, pid));
    if (cmd.type === 'duel_challenge') {
      if (id !== value && state.players[id] && state.players[value]?.status === 'active' && !open(id) && !open(value)) {
        state.duels.push({ id: randomToken(4), a: id, b: value, status: 'pending', picks: {}, winnerId: null, at: ctx.now });
        state.duels = state.duels.slice(-12);
      }
      return true;
    }
    if (cmd.type === 'duel_respond') {
      const d = open(id);
      if (d && d.status === 'pending') {
        if (value === 'accept' && d.b === id) Object.assign(d, { status: 'picking', at: ctx.now });
        else if (value === 'decline') state.duels = state.duels.filter((x) => x !== d);
      }
      return true;
    }
    if (cmd.type === 'duel_pick') {
      const d = open(id);
      if (d && d.status === 'picking' && Object.hasOwn(BEATS, value) && !d.picks[id]) {
        d.picks[id] = value;
        if (d.picks[d.a] && d.picks[d.b]) resolve(ctx, d);
      }
      return true;
    }
    return false;
  },
  tick(ctx) {
    ctx.state.duels = ctx.state.duels.filter((d) => d.status === 'done' || ctx.now - d.at < TIMEOUT_MS);
  },
  gone(ctx, id) {
    ctx.state.duels = ctx.state.duels.filter((d) => d.status === 'done' || !involves(d, id));
  },
  pub(state, view) {
    view.duels = state.duels.slice(-5).map((d) => ({
      id: d.id,
      a: d.a,
      b: d.b,
      status: d.status,
      winnerId: d.winnerId,
      // Seçimler ancak iki taraf da oynayınca görünür.
      picks: d.status === 'done' ? d.picks : undefined,
    }));
  },
  priv(state, id, view) {
    const d = [...state.duels].reverse().find((x) => involves(x, id));
    if (!d) return;
    const other = nameOf(state, d.a === id ? d.b : d.a);
    if (d.status === 'pending') {
      view.duel =
        d.b === id
          ? { action: { command: 'duel_respond', title: `${other} sana meydan okuyor!`, options: [{ value: 'decline', label: 'Reddet', icon: '🙅' }, { value: 'accept', label: 'Kabul', icon: '⚔️' }] } }
          : { action: { command: 'duel_respond', title: `${other} bekleniyor…`, options: [{ value: 'decline', label: 'Vazgeç', icon: '✖️' }] } };
    } else if (d.status === 'picking') {
      view.duel = d.picks[id]
        ? { info: [`${other} bekleniyor…`] }
        : { action: { command: 'duel_pick', title: `${other} ile düello: seçimini yap`, options: PICKS } };
    } else if (Date.now() - d.at < RESULT_MS) {
      const result = !d.winnerId ? 'Berabere!' : d.winnerId === id ? 'Kazandın! 🏆' : 'Kaybettin.';
      const mine = state.penalties?.find((p) => p.id === id);
      view.duel = { info: [`${other} ile düello: ${result}`, ...(mine ? [`Cezan: ${mine.text}`] : [])] };
    }
  },
};

// Düello: iki kişi taş-kağıt-makas ya da refleks oynar, art arda birkaç tur sürebilir. Grup oyunlarından bağımsız yürür.
import { DUEL_KINDS, DUEL_ROUNDS, EARLY, isDuelKind, MIN_REFLEX_MS, scoreText, showPick } from '../duels';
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

const roundsOf = (d: Duel) => d.rounds ?? 1;

/** Turun kazananı; eşitlikte null. */
function winnerOf(d: Duel): string | null {
  const a = d.picks[d.a]!;
  const b = d.picks[d.b]!;
  if (a === b) return null;
  if (d.kind === 'reflex') return b === EARLY || (a !== EARLY && Number(a) < Number(b)) ? d.a : d.b;
  return BEATS[a] === b ? d.a : d.b;
}

/** Refleks süresi ya da el; geçersizse null. */
function readPick(d: Duel, value: string): string | null {
  // Bir önceki tura ait geç dokunuş yeni tura sayılmaz.
  const [round, pick] = value.includes(':') ? value.split(':') : ['', value];
  if (round && Number(round) !== (d.round ?? 1)) return null;
  if (d.kind !== 'reflex') return Object.hasOwn(BEATS, pick!) ? pick! : null;
  if (pick === EARLY) return EARLY;
  const ms = Number(pick);
  if (!pick || !Number.isInteger(ms) || ms < 0 || ms > 60000) return null;
  return ms < MIN_REFLEX_MS ? EARLY : String(ms);
}

/** Refleks turunda yeşilin yanma gecikmesi önceden kestirilemesin. */
const setSignal = (ctx: Ctx, d: Duel) => {
  if (d.kind === 'reflex') d.wait = 1500 + Math.floor(ctx.rng() * 3000);
};

function resolve(ctx: Ctx, d: Duel) {
  const winnerId = winnerOf(d);
  d.wins ??= {};
  if (winnerId) {
    d.wins[winnerId] = (d.wins[winnerId] ?? 0) + 1;
    give(ctx, winnerId, 'duel', levelMultiplier(ctx.state.difficulties));
    bump(ctx, winnerId, 'dueled');
  }
  d.last = { round: d.round ?? 1, picks: d.picks, winnerId };
  d.at = ctx.now;
  if (d.last.round >= roundsOf(d)) return finish(ctx, d);
  Object.assign(d, { picks: {}, round: d.last.round + 1 });
  setSignal(ctx, d);
}

/** Seri bitti (ya da yarıda kaldı): oynanan turlara göre sonuç. */
function finish(ctx: Ctx, d: Duel) {
  const [a, b] = [d.wins?.[d.a] ?? 0, d.wins?.[d.b] ?? 0];
  d.status = 'done';
  d.at = ctx.now;
  d.winnerId = a === b ? null : a > b ? d.a : d.b;
  const run = (ctx.state.duelRun ??= { played: 0, net: {} });
  // Kaç tur sürerse sürsün bir düello ceza aralığında tek maçtır.
  for (const id of [d.a, d.b]) run.net[id] = (run.net[id] ?? 0) + (d.winnerId === id ? 1 : d.winnerId ? -1 : 0);
  if (++run.played >= DUEL_INTERVAL) {
    penalizeExtremes(ctx, run.net);
    delete ctx.state.duelRun;
  }
  const names = `${nameOf(ctx.state, d.a)} vs ${nameOf(ctx.state, d.b)}`;
  const score = roundsOf(d) > 1 ? ` (${scoreText(d, d.a, d.b)})` : '';
  log(ctx, 'duel', `${GAMES.duel.short} ${names}: ${d.winnerId ? `${nameOf(ctx.state, d.winnerId)} kazandı` : 'berabere'}${score}.`, !!d.winnerId);
}

/** Yarıda kalan seride oynanan turlar sayılır; hiç tur oynanmadıysa düello düşer. */
function drop(ctx: Ctx, gone: (d: Duel) => boolean) {
  const { state } = ctx;
  for (const d of state.duels) if (d.status === 'picking' && d.last && gone(d)) finish(ctx, d);
  state.duels = state.duels.filter((d) => d.status === 'done' || !gone(d));
}

export const duelExtension: Extension = {
  command(ctx, cmd) {
    const { state } = ctx;
    const id = cmd.playerId;
    const value = String(cmd.payload.value ?? '');
    const open = (pid: string) => state.duels.find((d) => d.status !== 'done' && involves(d, pid));
    if (cmd.type === 'duel_challenge') {
      // "rakip|tür|tur sayısı"; yalnızca rakip gelirse tek tur taş-kağıt-makas.
      const [rival = '', kind = 'rps', count = '1'] = value.split('|');
      const rounds = Number(count);
      if (!isDuelKind(kind) || !DUEL_ROUNDS.includes(rounds)) return true;
      if (id !== rival && state.players[id] && state.players[rival]?.status === 'active' && !open(id) && !open(rival)) {
        state.duels.push({ id: randomToken(4), a: id, b: rival, kind, rounds, round: 1, wins: {}, status: 'pending', picks: {}, winnerId: null, at: ctx.now });
        state.duels = state.duels.slice(-12);
      }
      return true;
    }
    if (cmd.type === 'duel_respond') {
      const d = open(id);
      if (d && d.status === 'pending') {
        if (value === 'accept' && d.b === id) Object.assign(d, { status: 'picking', at: ctx.now }), setSignal(ctx, d);
        else if (value === 'decline') state.duels = state.duels.filter((x) => x !== d);
      }
      return true;
    }
    if (cmd.type === 'duel_pick') {
      const d = open(id);
      const pick = d?.status === 'picking' && !d.picks[id] ? readPick(d, value) : null;
      if (d && pick) {
        d.picks[id] = pick;
        if (d.picks[d.a] && d.picks[d.b]) resolve(ctx, d);
      }
      return true;
    }
    return false;
  },
  tick(ctx) {
    drop(ctx, (d) => d.status !== 'done' && ctx.now - d.at >= TIMEOUT_MS);
  },
  gone(ctx, id) {
    drop(ctx, (d) => involves(d, id));
  },
  pub(state, view) {
    // Süren düellolar hep görünür; bitenlerden yalnızca sonuncular.
    view.duels = state.duels.filter((d, i, all) => d.status !== 'done' || i >= all.length - 5).map((d) => ({
      id: d.id,
      a: d.a,
      b: d.b,
      status: d.status,
      winnerId: d.winnerId,
      kind: d.kind ?? 'rps',
      rounds: roundsOf(d),
      round: d.round ?? 1,
      wins: d.wins ?? {},
      last: d.last,
      // Seçimler ancak iki taraf da oynayınca görünür.
      picks: d.status === 'done' ? d.picks : undefined,
    }));
  },
  priv(state, id, view) {
    const d = [...state.duels].reverse().find((x) => involves(x, id));
    if (!d) return;
    const rival = d.a === id ? d.b : d.a;
    const other = nameOf(state, rival);
    const kind = DUEL_KINDS[d.kind ?? 'rps'];
    const many = roundsOf(d) > 1;
    const offer = `${kind.icon} ${kind.name}${many ? ` · ${roundsOf(d)} tur` : ''}`;
    const round = d.round ?? 1;
    if (d.status === 'pending') {
      view.duel =
        d.b === id
          ? { action: { command: 'duel_respond', title: `${other} sana meydan okuyor! ${offer}`, options: [{ value: 'decline', label: 'Reddet', icon: '🙅' }, { value: 'accept', label: 'Kabul', icon: '⚔️' }] } }
          : { action: { command: 'duel_respond', title: `${other} bekleniyor… ${offer}`, options: [{ value: 'decline', label: 'Vazgeç', icon: '✖️' }] } };
    } else if (d.status === 'picking') {
      view.duel = d.picks[id]
        ? { info: [...(d.kind === 'reflex' ? [d.picks[id] === EARLY ? 'Erken dokundun!' : `Süren: ${showPick(d.picks[id])}`] : []), `${other} bekleniyor…`] }
        : d.kind === 'reflex'
          ? { reflex: { key: `${d.id}:${round}`, round, wait: d.wait ?? 2500 } }
          : { action: { command: 'duel_pick', title: many ? `${round}. tur: seçimini yap` : `${other} ile düello: seçimini yap`, options: PICKS.map((o) => ({ ...o, value: `${round}:${o.value}` })) } };
    } else if (Date.now() - d.at < RESULT_MS) {
      const result = !d.winnerId ? 'Berabere!' : d.winnerId === id ? 'Kazandın! 🏆' : 'Kaybettin.';
      const mine = state.penalties?.find((p) => p.id === id);
      view.duel = { info: [`${other} ile düello: ${result}${many ? ` ${scoreText(d, id, rival)}` : ''}`, ...(mine ? [`Cezan: ${mine.text}`] : [])] };
    }
  },
};

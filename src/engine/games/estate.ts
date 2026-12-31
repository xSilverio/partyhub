// Monopoly: zar at, yürü, yer al, kira topla. Ceza karesi Doğruluk mu Cesaret mi havuzundan soru çeker.
// Kimse elenmez ve para eksiye düşmez: borcunu ödeyemeyen ceza kartı çeker, pas geçerse en ucuz yerini bırakır.
import {
  buildCost, COLORS, DICE_MS, JAIL, lapsFor, LUCK_CARDS, MAX_LEVEL, MONEY, ownsStreet, rentOf, STEP_MS, TILES, wrap, type EstateView, type Lots,
} from '../../estate';
import { GAMES } from '../../games';
import { levelMultiplier } from '../../score';
import type { Question, TodKind } from '../../types';
import type { GameModule } from '../engine';
import { activePlayers, bump, give, isGm, levelsOf, log, nameOf, penaltyLevelsOf } from '../helpers';
import type { Ctx, HostState } from '../state';
import type { Action } from '../views';

/** Süresi dolunca zar kendiliğinden atılır, teklif geçilir: oyun uyuyan telefonu beklemez. */
const ROLL_MS = 25000;
const BUY_MS = 20000;
const NOTE_MS = 3200;
const LUCK_MS = 4500;
/** İlk zar, açılış sahnesi bittikten sonra sayılır. */
const INTRO_MS = 7000;
/** Kodeste çift atmak için deneme hakkı. */
const TRIES = 3;
/** Oyun sonunda ilk üçün puan katı. */
const PRIZES = [3, 2, 1];
/** Bu tutardan sonraki kiralar gecenin zaman çizgisine yazılır. */
const BIG_RENT = 200;

interface Seat {
  cash: number;
  at: number;
  color: number;
  /** Kodesteyse kalan deneme hakkı. */
  jail?: number;
}

interface Data {
  phase: 'roll' | 'move' | 'buy' | 'card' | 'luck' | 'note' | 'end';
  turn: string;
  /** Sıra, katılış anına göre döner. */
  joined: number;
  lap: number;
  laps: number;
  seats: Record<string, Seat>;
  lots: Lots;
  pot: number;
  /** Aşamanın bittiği an; ceza kartında ve sonda 0 (süre yok). */
  until: number;
  /** Bu turda üst üste atılan çift. */
  doubles: number;
  again: boolean;
  move?: EstateView['move'];
  note?: EstateView['note'];
  /** Kart açıkken ya da kapanınca yapılacaklar. */
  luck?: number;
  owed?: number;
  card?: { q: Question; kind: TodKind; why: 'tile' | 'debt' | 'jail'; partner: string | null; declined: string[] };
}

const seatOf = (data: Data) => data.seats[data.turn];
const altin = (n: number) => `${n} altın`;
const lotsOf = (data: Data, id: string) => Object.keys(data.lots).map(Number).filter((i) => data.lots[i]!.owner === id);
const worthOf = (data: Data, id: string) => data.seats[id]!.cash + lotsOf(data, id).reduce((sum, i) => sum + TILES[i]!.price! + data.lots[i]!.level * buildCost(i), 0);

/** Masada olmayan aktif oyuncuya yer açar (oyun sırasında katılanlar). */
function sync(state: HostState, data: Data) {
  for (const p of activePlayers(state)) {
    if (data.seats[p.id]) continue;
    const taken = new Set(Object.values(data.seats).map((s) => s.color));
    const color = COLORS.findIndex((_, i) => !taken.has(i));
    data.seats[p.id] = { cash: MONEY.start, at: 0, color: Math.max(0, color) };
  }
}

function setPhase(ctx: Ctx, data: Data, phase: Data['phase'], ms: number) {
  data.phase = phase;
  data.until = ms ? ctx.now + ms : 0;
}

function say(ctx: Ctx, data: Data, icon: string, text: string) {
  data.note = { icon, text };
  setPhase(ctx, data, 'note', NOTE_MS);
}

/** Ödeyebildiği kadarını öder; kalan borcu döndürür. `to` yoksa para parkta birikir. */
function charge(data: Data, id: string, amount: number, to?: string): number {
  const seat = data.seats[id]!;
  const paid = Math.min(seat.cash, amount);
  seat.cash -= paid;
  if (to) data.seats[to]!.cash += paid;
  else data.pot += paid;
  return amount - paid;
}

function finish(ctx: Ctx, data: Data) {
  setPhase(ctx, data, 'end', 0);
  Object.assign(data, { note: undefined, luck: undefined, card: undefined });
  const order = activePlayers(ctx.state).filter((p) => data.seats[p.id]).map((p) => ({ id: p.id, worth: worthOf(data, p.id) })).sort((a, b) => b.worth - a.worth);
  const x = levelMultiplier(levelsOf(ctx.state));
  // Küçük grupta yalnızca üst yarı puan alır; eşitler aynı dereceyi paylaşır.
  const places = Math.min(PRIZES.length, Math.ceil(order.length / 2));
  for (const { id, worth } of order) {
    const place = order.findIndex((o) => o.worth === worth);
    if (place < places) give(ctx, id, 'estate', PRIZES[place]! * x);
  }
  if (order[0]) log(ctx, 'estate', `${GAMES.estate.short} kazananı ${nameOf(ctx.state, order[0].id)}: ${altin(order[0].worth)} değerinde mal varlığı.`, true);
}

function beginRoll(ctx: Ctx, data: Data, extra = 0) {
  Object.assign(data, { again: false, note: undefined, luck: undefined, card: undefined, owed: 0 });
  setPhase(ctx, data, 'roll', ROLL_MS + extra);
}

/** Çift atan bir daha oynar; değilse sıra geçer, herkes oynadıysa yeni el başlar. */
function nextTurn(ctx: Ctx, data: Data) {
  ctx.state.game!.round++;
  if (data.again && seatOf(data) && !seatOf(data)!.jail) return beginRoll(ctx, data);
  const players = activePlayers(ctx.state);
  const next = players.find((p) => p.joinedAt > data.joined);
  // Sonradan gelenlerle kalabalıklaşan oyun uzamasın: el sayısı yeni kişi sayısına göre kısalır.
  if (!next) data.laps = Math.max(data.lap, Math.min(data.laps, lapsFor(players.length)));
  if (!next && ++data.lap > data.laps) {
    data.lap = data.laps;
    return finish(ctx, data);
  }
  const p = next ?? players[0];
  Object.assign(data, { turn: p?.id ?? '', joined: p?.joinedAt ?? 0, doubles: 0 });
  beginRoll(ctx, data);
}

function walk(ctx: Ctx, data: Data, steps: number, dice?: [number, number]) {
  const seat = seatOf(data)!;
  data.move = { n: (data.move?.n ?? 0) + 1, id: data.turn, from: seat.at, steps, ...(dice && { dice }) };
  data.luck = undefined;
  setPhase(ctx, data, 'move', (dice ? DICE_MS : 200) + Math.abs(steps) * STEP_MS + 350);
}

function arrest(ctx: Ctx, data: Data, why: string) {
  Object.assign(seatOf(data)!, { at: JAIL, jail: TRIES });
  data.again = false;
  say(ctx, data, '🚓', `${nameOf(ctx.state, data.turn)} kodese girdi. ${why}`);
  log(ctx, 'estate', `${nameOf(ctx.state, data.turn)} kodese girdi.`);
}

/** Taş yürümeden atılan zar; not, zar durduktan sonra okunur. */
function showDice(data: Data, dice: [number, number]) {
  data.move = { n: (data.move?.n ?? 0) + 1, id: data.turn, from: seatOf(data)!.at, steps: 0, dice };
  data.until += DICE_MS;
}

function roll(ctx: Ctx, data: Data) {
  const die = () => 1 + Math.floor(ctx.rng() * 6);
  const dice: [number, number] = [die(), die()];
  const seat = seatOf(data)!;
  const double = dice[0] === dice[1];
  if (seat.jail) {
    if (!double && --seat.jail > 0) {
      say(ctx, data, '🔒', `${nameOf(ctx.state, data.turn)} çift atamadı, kodeste kaldı.`);
      return showDice(data, dice);
    }
    // Hakkı bitince kefalet kendiliğinden ödenir.
    if (!double) charge(data, data.turn, MONEY.bail);
    delete seat.jail;
  } else if (double && ++data.doubles === 3) {
    arrest(ctx, data, 'Üç kez üst üste çift attı!');
    return showDice(data, dice);
  } else data.again = double;
  walk(ctx, data, dice[0] + dice[1], dice);
}

const candidates = (state: HostState, data: Data) => activePlayers(state).filter((p) => p.id !== data.turn && !data.card?.declined.includes(p.id));
/** Görev ikinci bir oyuncu istiyorsa kurayla seçilir; istemeyen çekilir. */
function pickPartner(ctx: Ctx, data: Data) {
  const open = data.card?.q.partner ? candidates(ctx.state, data) : [];
  if (data.card) data.card.partner = open.length ? open[Math.floor(ctx.rng() * open.length)]!.id : null;
}

async function drawPenalty(ctx: Ctx, data: Data, why: 'tile' | 'debt' | 'jail') {
  const kind: TodKind = ctx.rng() < 0.5 ? 'truth' : 'dare';
  data.card = { q: await ctx.draw('truth_or_dare', kind, penaltyLevelsOf(ctx.state)), kind, why, partner: null, declined: [] };
  pickPartner(ctx, data);
  data.note = undefined;
  data.luck = undefined;
  setPhase(ctx, data, 'card', 0);
}

function settleCard(ctx: Ctx, data: Data, done: boolean) {
  const { q, kind, why, partner } = data.card!;
  const id = data.turn;
  const name = nameOf(ctx.state, id);
  const seat = seatOf(data)!;
  let after = '';
  if (done) {
    give(ctx, id, 'estate', q.x);
    if (partner) give(ctx, partner, 'estate', q.x / 2, true);
    if (kind === 'dare') bump(ctx, id, 'dared');
    if (why === 'debt') after = 'Borcu silindi.';
    if (why === 'jail') {
      delete seat.jail;
      data.again = true;
      after = 'Kodesten çıktı, zarı atabilir.';
    }
  } else if (why === 'tile') {
    const paid = Math.min(seat.cash, MONEY.skip);
    charge(data, id, MONEY.skip);
    after = paid ? `${altin(paid)} ödedi.` : 'Parası da yok, bu seferlik geçti.';
  } else if (why === 'debt') {
    const cheapest = lotsOf(data, id).sort((a, b) => TILES[a]!.price! - TILES[b]!.price!)[0];
    if (cheapest !== undefined) delete data.lots[cheapest];
    after = cheapest === undefined ? 'Verecek yeri de yok, bu seferlik geçti.' : `Borcuna karşılık ${TILES[cheapest]!.name} elinden gitti.`;
  } else after = 'Kodeste kaldı.';
  data.card = undefined;
  data.owed = 0;
  say(ctx, data, done ? '✅' : '💸', `${name} ${done ? 'cezasını yaptı!' : 'pas geçti.'} ${after}`);
  log(ctx, 'estate', `${name} ${kind === 'truth' ? 'Doğruluk' : 'Cesaret'} cezasını ${done ? 'yaptı' : 'pas geçti'}: “${q.text}”`, done && kind === 'dare');
}

function openLuck(ctx: Ctx, data: Data) {
  const id = data.turn;
  const pick = Math.floor(ctx.rng() * LUCK_CARDS.length);
  const card = LUCK_CARDS[pick]!;
  const others = activePlayers(ctx.state).filter((p) => p.id !== id && data.seats[p.id]).map((p) => p.id);
  data.luck = pick;
  // Para hemen el değiştirir; yürüten kartlar okunduktan sonra oynar.
  if (card.money && card.money > 0) seatOf(data)!.cash += card.money;
  const due = (card.money && card.money < 0 ? -card.money : 0) + (card.perLot ?? 0) * lotsOf(data, id).length;
  if (due) data.owed = charge(data, id, due);
  if (card.each) for (const other of others) card.each > 0 ? charge(data, other, card.each, id) : (data.owed = (data.owed ?? 0) + charge(data, id, -card.each, other));
  if (card.richest) {
    const rich = others.sort((a, b) => data.seats[b]!.cash - data.seats[a]!.cash)[0];
    if (rich) charge(data, rich, card.richest, id);
  }
  setPhase(ctx, data, 'luck', LUCK_MS);
}

/** Not ya da şans kartı okunduktan sonra ne olacağı. */
async function carryOn(ctx: Ctx, data: Data) {
  if (data.owed) return drawPenalty(ctx, data, 'debt');
  const card = data.phase === 'luck' && data.luck !== undefined ? LUCK_CARDS[data.luck]! : undefined;
  const at = seatOf(data)?.at ?? 0;
  if (card?.go === 'jail') return arrest(ctx, data, 'Gürültü yaptı!');
  if (card?.go) return walk(ctx, data, distance(at, (i) => TILES[i]!.kind === card.go));
  if (card?.steps) return walk(ctx, data, card.steps);
  if (card?.again) data.again = true;
  nextTurn(ctx, data);
}

function distance(at: number, found: (tile: number) => boolean) {
  for (let n = 1; n < TILES.length; n++) if (found(wrap(at + n))) return n;
  return TILES.length;
}

/** Taş durunca karenin işi. */
async function land(ctx: Ctx, data: Data) {
  const { state } = ctx;
  const id = data.turn;
  const seat = seatOf(data)!;
  const name = nameOf(state, id);
  const { from, steps } = data.move!;
  const passed = steps > 0 && from + steps >= TILES.length;
  seat.at = wrap(from + steps);
  if (passed) seat.cash += MONEY.lap;
  const tile = TILES[seat.at]!;
  const lot = data.lots[seat.at];
  switch (tile.kind) {
    case 'lot': {
      if (!lot) return seat.cash >= tile.price! ? setPhase(ctx, data, 'buy', BUY_MS) : say(ctx, data, '💸', `${tile.name} ${altin(tile.price!)}. ${name} için şimdilik pahalı.`);
      if (lot.owner === id) {
        return lot.level < MAX_LEVEL && seat.cash >= buildCost(seat.at) ? setPhase(ctx, data, 'buy', BUY_MS) : say(ctx, data, '🏠', `${name} kendi yerinde: ${tile.name}.`);
      }
      const rent = rentOf(seat.at, lot.level, ownsStreet(data.lots, lot.owner, tile.street!));
      data.owed = charge(data, id, rent, lot.owner);
      if (rent >= BIG_RENT) log(ctx, 'estate', `${name}, ${tile.name} için ${nameOf(state, lot.owner)} kasasına ${altin(rent)} kira ödedi.`);
      return say(ctx, data, '💰', data.owed ? `${tile.name} kirası ${altin(rent)}. ${name} yetiştiremedi: borcu için ceza kartı!` : `${tile.name} kirası: ${name} → ${nameOf(state, lot.owner)}, ${altin(rent)}.`);
    }
    case 'penalty':
      return drawPenalty(ctx, data, 'tile');
    case 'luck':
      return openLuck(ctx, data);
    case 'tax':
      data.owed = charge(data, id, MONEY.tax);
      return say(ctx, data, '🧾', data.owed ? `Vergi ${altin(MONEY.tax)}. ${name} yetiştiremedi: borcu için ceza kartı!` : `${name} ${altin(MONEY.tax)} vergi ödedi. Para parkta birikiyor.`);
    case 'park': {
      const won = data.pot;
      seat.cash += won;
      data.pot = 0;
      if (won >= BIG_RENT) log(ctx, 'estate', `${name} parkta ${altin(won)} buldu.`, true);
      return say(ctx, data, '🌳', won ? `${name} parkta biriken ${altin(won)} parayı topladı!` : `${name} parkta dinleniyor.`);
    }
    case 'police':
      return arrest(ctx, data, 'Polise yakalandı!');
    case 'jail':
      return say(ctx, data, '👋', `${name} kodese ziyarete geldi.`);
    case 'start':
      return say(ctx, data, '🏁', `${name} başlangıçta: +${altin(MONEY.lap)}.`);
  }
}

function buy(ctx: Ctx, data: Data, yes: boolean) {
  const seat = seatOf(data)!;
  const name = nameOf(ctx.state, data.turn);
  const tile = TILES[seat.at]!;
  const lot = data.lots[seat.at];
  if (!yes) return say(ctx, data, '🤷', `${name}, ${tile.name} için “kalsın” dedi.`);
  if (lot) {
    seat.cash -= buildCost(seat.at);
    lot.level++;
    return say(ctx, data, '🏗️', `${name}, ${tile.name} üstüne kat çıktı!`);
  }
  seat.cash -= tile.price!;
  data.lots[seat.at] = { owner: data.turn, level: 0 };
  const whole = ownsStreet(data.lots, data.turn, tile.street!);
  log(ctx, 'estate', `${name} ${tile.name} sahibi oldu.${whole ? ' Sokağın tamamı onun!' : ''}`, whole);
  say(ctx, data, '🏠', whole ? `${name} ${tile.name} aldı. Sokağın tamamı onun: kiralar iki katı!` : `${name} ${tile.name} sahibi oldu!`);
}

/** Süresi dolan ya da GM'in geçtiği aşama. */
async function expire(ctx: Ctx, data: Data) {
  if (!seatOf(data)) return nextTurn(ctx, data);
  if (data.phase === 'roll') roll(ctx, data);
  else if (data.phase === 'move') await land(ctx, data);
  else if (data.phase === 'buy') buy(ctx, data, false);
  else if (data.phase === 'card') settleCard(ctx, data, false);
  else if (data.phase === 'note' || data.phase === 'luck') await carryOn(ctx, data);
}

export const estate: GameModule<Data> = {
  async start(ctx) {
    const first = activePlayers(ctx.state)[0];
    const data: Data = {
      phase: 'roll', turn: first?.id ?? '', joined: first?.joinedAt ?? 0, lap: 1, laps: lapsFor(activePlayers(ctx.state).length),
      seats: {}, lots: {}, pot: 0, until: 0, doubles: 0, again: false,
    };
    sync(ctx.state, data);
    beginRoll(ctx, data, INTRO_MS);
    return data;
  },
  async act(ctx, data, id, value) {
    if (data.phase === 'card' && value === 'decline' && id === data.card!.partner) {
      data.card!.declined.push(id);
      return pickPartner(ctx, data);
    }
    const seat = seatOf(data);
    if (id !== data.turn || !seat) return;
    if (data.phase === 'roll') {
      if (value === 'roll') roll(ctx, data);
      else if (seat.jail && value === 'bail' && seat.cash >= MONEY.bail) {
        charge(data, id, MONEY.bail);
        delete seat.jail;
        roll(ctx, data);
      } else if (seat.jail && value === 'card') await drawPenalty(ctx, data, 'jail');
    } else if (data.phase === 'buy' && (value === 'buy' || value === 'leave')) buy(ctx, data, value === 'buy');
    else if (data.phase === 'card' && (value === 'done' || value === 'pass')) settleCard(ctx, data, value === 'done');
  },
  async next(ctx, data, id) {
    if (!isGm(ctx.state, id)) return true;
    if (data.phase === 'end') return false;
    // Zar atmayan oyuncunun sırası geçer.
    if (data.phase === 'roll') nextTurn(ctx, data);
    else await expire(ctx, data);
    return true;
  },
  /** Erken bitirilen oyunda da, bir el tamamlandıysa sıralama puanı verilir. */
  end(ctx, data) {
    if (data.phase !== 'end' && data.lap > 1) finish(ctx, data);
  },
  async tick(ctx, data) {
    sync(ctx.state, data);
    if (data.until && ctx.now >= data.until) await expire(ctx, data);
  },
  delay(data, ms) {
    if (data.until) data.until += ms;
  },
  gone(ctx, data, id) {
    for (const i of lotsOf(data, id)) delete data.lots[i];
    delete data.seats[id];
    if (data.phase === 'end') return;
    if (data.turn === id) {
      data.again = false;
      nextTurn(ctx, data);
    } else if (data.card?.partner === id) pickPartner(ctx, data);
  },
  pub(state, data) {
    const name = nameOf(state, data.turn);
    const seat = seatOf(data);
    const tile = seat && TILES[seat.at]!;
    const lot = seat && data.lots[seat.at];
    const players = activePlayers(state).filter((p) => data.seats[p.id]);
    const view: EstateView = {
      lap: data.lap,
      laps: data.laps,
      pot: data.pot,
      seats: players.map((p) => {
        const { cash, at, color, jail } = data.seats[p.id]!;
        return { id: p.id, cash, worth: worthOf(data, p.id), at, color: COLORS[color]!, ...(jail && { jail: true }) };
      }),
      lots: data.lots,
      move: data.move,
      note: data.phase === 'note' ? data.note : undefined,
      luck: data.phase === 'luck' && data.luck !== undefined ? LUCK_CARDS[data.luck]!.text : undefined,
      why: data.card?.why,
      offer: data.phase === 'buy' && seat ? { tile: seat.at, cost: lot ? buildCost(seat.at) : tile!.price!, ...(lot && { build: true }) } : undefined,
    };
    const title =
      data.phase === 'roll' ? (seat?.jail ? `${name} kodeste` : `Sıra: ${name}`)
      : data.phase === 'move' ? `${name} yürüyor…`
      : data.phase === 'buy' ? `${name} karar veriyor`
      : data.phase === 'card' ? `${name} ceza kartı çekti`
      : data.phase === 'luck' ? `${name} şans kartı çekti`
      : data.phase === 'end' ? 'Mal varlıkları sayıldı!'
      : name;
    const prompt =
      data.phase === 'card' ? data.card!.q.text
      : data.phase === 'luck' ? view.luck
      : data.phase === 'note' ? data.note?.text
      : data.phase === 'buy' ? `${tile!.name} ${lot ? 'için kat çıkmak' : 'satılık'}: ${altin(view.offer!.cost)}`
      : undefined;
    return {
      phase: data.phase,
      activeId: data.phase === 'end' ? undefined : data.turn,
      crew: data.card?.partner ? [data.card.partner] : undefined,
      title,
      prompt,
      kind: data.card?.kind,
      source: data.card?.q.source,
      x: data.card?.q.x,
      deadline: (data.phase === 'roll' || data.phase === 'buy') && data.until ? data.until : undefined,
      estate: view,
    };
  },
  priv(state, data, id) {
    const act = (title: string, options: Action['options']) => ({ action: { command: 'act' as const, title, options } });
    if (data.phase === 'card' && id === data.card!.partner) {
      return { info: [`Bu cezada ${nameOf(state, data.turn)} ile sen de varsın: yapılırsa ek puan alırsın.`], ...act('İstemiyorsan', [{ value: 'decline', label: 'Ben yokum', icon: '🙅' }]) };
    }
    const seat = seatOf(data);
    if (id !== data.turn || !seat) return {};
    if (data.phase === 'roll') {
      if (!seat.jail) return act(data.doubles ? 'Çift attın, bir daha!' : 'Sıra sende!', [{ value: 'roll', label: 'Zar at', icon: '🎲' }]);
      return act(`Kodestesin (${seat.jail} hakkın var)`, [
        { value: 'roll', label: 'Çift atmayı dene', icon: '🎲' },
        ...(seat.cash >= MONEY.bail ? [{ value: 'bail', label: `${altin(MONEY.bail)} öde, çık`, icon: '💰' }] : []),
        { value: 'card', label: 'Ceza kartı çek', icon: '🔥' },
      ]);
    }
    if (data.phase === 'buy') {
      const lot = data.lots[seat.at];
      const cost = lot ? buildCost(seat.at) : TILES[seat.at]!.price!;
      return act(`${TILES[seat.at]!.name}: ${altin(cost)}`, [{ value: 'buy', label: lot ? 'Kat çık' : 'Satın al', icon: '🏠' }, { value: 'leave', label: 'Kalsın', icon: '✖️' }]);
    }
    if (data.phase === 'card') {
      const cheapest = lotsOf(data, id).length ? 'Pas (yer gider)' : 'Pas';
      const pass = data.card!.why === 'tile' ? `Pas (${altin(Math.min(seat.cash, MONEY.skip))})` : data.card!.why === 'debt' ? cheapest : 'Pas (kodeste kal)';
      return act('Cezanı yapınca işaretle', [{ value: 'done', label: 'Yaptım', icon: '✅' }, { value: 'pass', label: pass, icon: '⏭️' }]);
    }
    return {};
  },
};

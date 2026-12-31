// Aralık cezaları: her oyunun doğal bir aralığı sonunda o aralığın en iyisi ve en kötüsü ceza alır.
// Puana dokunmaz; GM kapatabilir.
import { activePlayers, nameOf, penaltyLevelsOf } from './helpers';
import type { PenaltyMode } from '../penalties';
import type { Difficulty } from '../types';
import POOL from '../../data/penalties.json';
import type { Ctx, HostState } from './state';

export interface Penalty {
  id: string;
  name: string;
  text: string;
  /** Aralığın en iyisi mi. */
  best: boolean;
  /** Shot cezasında yoktur. */
  level?: Difficulty;
}

/** Düelloda aralık: bu kadar maç. */
export const DUEL_INTERVAL = 3;

const SHOT = '🥃 Bir shot! (içmiyorsan bir bardak su)';

const tasksOf = (s: HostState, level: Difficulty): string[] => (level === 'extreme' && s.penaltySpicy !== false ? [...POOL.extreme, ...POOL.spicy] : POOL[level]);

/** Seçili bir seviyeden, o seviye tükenene kadar aynısı gelmeyen görev. */
function drawTask(ctx: Ctx): Pick<Penalty, 'text' | 'level'> {
  const { state } = ctx;
  const level = pick(ctx, penaltyLevelsOf(state));
  const all = tasksOf(state, level);
  const seen = new Set(state.penaltySeen);
  let fresh = all.filter((t) => !seen.has(t));
  if (!fresh.length) {
    const again = new Set(all);
    state.penaltySeen = state.penaltySeen?.filter((t) => !again.has(t));
    fresh = all;
  }
  const text = pick(ctx, fresh);
  (state.penaltySeen ??= []).push(text);
  return { text: `🎭 ${text}`, level };
}

/** Karışıkta üç cezadan biri shot. */
const draw = (ctx: Ctx, mode: PenaltyMode) => (mode === 'shot' || (mode === 'mix' && ctx.rng() < 1 / 3) ? { text: SHOT } : drawTask(ctx));

const pick = <T>(ctx: Ctx, list: T[]) => list[Math.floor(ctx.rng() * list.length)]!;

/**
 * Puanı en yüksek ve en düşük birer kişiye ceza yazar (eşitlikte rastgele biri).
 * Herkes eşitse ayrım yoktur, ceza çıkmaz.
 */
export function penalizeExtremes(ctx: Ctx, scores: Record<string, number>): void {
  const mode = ctx.state.penaltyMode ?? 'mix';
  const ids = Object.keys(scores).filter((id) => ctx.state.players[id]?.status === 'active');
  if (mode === 'off' || !ids.length) return;
  const values = ids.map((id) => scores[id]!);
  const max = Math.max(...values);
  const min = Math.min(...values);
  if (max === min) return;
  ctx.state.penalties = [max, min].map((value, i) => {
    const id = pick(ctx, ids.filter((x) => scores[x] === value));
    return { id, name: nameOf(ctx.state, id), best: i === 0, ...draw(ctx, mode) };
  });
}

/** Grup oyunu aralığı: son aralıktan beri kazanılan puanlara bakılır. */
export function settleInterval(ctx: Ctx, key: string): void {
  const game = ctx.state.game!;
  if (game.checked === key) return;
  game.checked = key;
  const mark = game.mark ?? {};
  penalizeExtremes(ctx, Object.fromEntries(activePlayers(ctx.state).map((p) => [p.id, (game.gained[p.id] ?? 0) - (mark[p.id] ?? 0)])));
  game.mark = { ...game.gained };
}

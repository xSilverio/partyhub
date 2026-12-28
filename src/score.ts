import type { Difficulty, Player, ScoreKey } from './types';

export const MULTIPLIERS: Record<Difficulty, number> = { soft: 1, medium: 1.5, bold: 2, extreme: 3 };

export const BASE_POINTS: Record<ScoreKey, number> = {
  ice_breaker: 0,
  nhie: 10,
  truth_or_dare: 15,
  most_likely: 10,
  vampire: 20,
  duel: 10,
  know: 10,
};

export const MIN_MULTIPLIER = 0.8;
export const MAX_MULTIPLIER = 3;
export const clampMultiplier = (x: number) => Math.round(Math.min(MAX_MULTIPLIER, Math.max(MIN_MULTIPLIER, x)) * 10) / 10;

/** Soruya bağlı olmayan puanlar için seçili seviyelerin ortalaması. */
export const levelMultiplier = (levels: readonly Difficulty[]) => levels.reduce((sum, d) => sum + MULTIPLIERS[d], 0) / (levels.length || 1);

/** taban * çarpan; asla negatif değil. */
export function points(key: ScoreKey, multiplier: number): number {
  return Math.max(0, Math.round(BASE_POINTS[key] * multiplier));
}

/** Puanı ekler; negatif değerler yok sayılır (eksi puan yok). */
export function award(player: Player, key: ScoreKey, multiplier: number): number {
  const p = points(key, multiplier);
  if (p === 0) return 0;
  player.score += p;
  player.breakdown[key] = (player.breakdown[key] ?? 0) + p;
  return p;
}

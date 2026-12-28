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

/** taban * zorluk çarpanı; asla negatif değil. */
export function points(key: ScoreKey, difficulty: Difficulty): number {
  return Math.max(0, Math.round(BASE_POINTS[key] * MULTIPLIERS[difficulty]));
}

/** Puanı ekler; negatif değerler yok sayılır (eksi puan yok). */
export function award(player: Player, key: ScoreKey, difficulty: Difficulty): number {
  const p = points(key, difficulty);
  if (p === 0) return 0;
  player.score += p;
  player.breakdown[key] = (player.breakdown[key] ?? 0) + p;
  return p;
}

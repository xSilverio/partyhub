import type { Difficulty, Player, ScoreKey } from './types';

/** Puan kademeleri: çok basit genel, normal genel, hafif kişisel, utandırıcı, çok kişisel. */
export const TIERS = [0.8, 1, 1.2, 1.6, 2] as const;
/** Her zorluk düğmesinin kapsadığı kademeler. */
export const LEVEL_TIERS: Record<Difficulty, readonly number[]> = { soft: [0.8, 1], medium: [1.2], bold: [1.6], extreme: [2] };
/** Sorudan bağımsız puanlarda (ve çarpanı yazılmamış sorularda) seviyenin çarpanı. */
export const MULTIPLIERS: Record<Difficulty, number> = { soft: 1, medium: 1.2, bold: 1.6, extreme: 2 };

export const BASE_POINTS: Record<ScoreKey, number> = {
  ice_breaker: 0,
  nhie: 10,
  truth_or_dare: 15,
  most_likely: 10,
  vampire: 20,
  duel: 10,
  know: 10,
  lookalike: 10,
  whowrote: 10,
  // Tabu'da bilinen her kelime takımdaki herkese yazılır.
  taboo: 5,
  wavelength: 10,
  charades: 20,
  twotruths: 10,
  // Ceza kartı bir kat, oyun sonunda ilk üç 3, 2 ve 1 kat.
  estate: 10,
};

/** En yakın kademe. */
export const snap = (x: number, tiers: readonly number[] = TIERS) => tiers.reduce((best, t) => (Math.abs(t - x) < Math.abs(best - x) ? t : best));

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

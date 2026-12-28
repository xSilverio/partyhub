// Tüm katmanların paylaştığı sözleşmeler.
export const DIFFICULTIES = ['soft', 'medium', 'bold', 'extreme'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const THEMES = ['neon', 'christmas', 'halloween', 'obsidian'] as const;
export type ThemeId = (typeof THEMES)[number];

export type GameId = 'ice_breaker' | 'nhie' | 'truth_or_dare' | 'most_likely' | 'vampire' | 'know' | 'lookalike' | 'whowrote' | 'taboo' | 'wavelength' | 'charades' | 'twotruths';
export type ScoreKey = GameId | 'duel';
export type QuestionGame = Exclude<GameId, 'vampire' | 'know' | 'lookalike' | 'whowrote' | 'taboo' | 'wavelength' | 'charades' | 'twotruths'>;
export type TodKind = 'truth' | 'dare';

export interface Question {
  text: string;
  source: 'stock' | 'ai' | 'json' | 'players';
  /** Bu sorunun puan çarpanı. */
  x: number;
  /** Görev başka bir oyuncuyu içerir; GM kim olacağını seçer. */
  partner?: boolean;
  /** Soruyu oyuncular belirliyor; `x` GM girene kadar 0. */
  custom?: boolean;
}

import type { PerkId } from './perks';

export type Stat = 'confessed' | 'dared' | 'dueled' | 'voted' | 'guessed' | 'mystery';

export const MAX_PLAYERS = 16;

export type PlayerStatus = 'active' | 'left' | 'kicked';

export interface Player {
  id: string;
  name: string;
  status: PlayerStatus;
  joinedAt: number;
  /** Karakter kodu (bkz. avatar.ts). */
  avatar?: string;
  perk?: PerkId;
  /** Gece ödülleri için sayaçlar. */
  stats?: Partial<Record<Stat, number>>;
  score: number;
  breakdown: Partial<Record<ScoreKey, number>>;
}

export interface TimelineEvent {
  at: number;
  type: string;
  text: string;
  highlight?: boolean;
}

export interface Command {
  id: string;
  playerId: string;
  type: string;
  payload: Record<string, unknown>;
  at: number;
}

export const GAME_NAMES: Record<ScoreKey, string> = {
  ice_breaker: 'Ice Breaker',
  nhie: 'Ben Hiç...',
  truth_or_dare: 'Doğruluk mu Cesaret mi',
  most_likely: 'En Çok Kim...?',
  vampire: 'Vampir Köylü',
  duel: '1v1',
  know: 'Beni Tanıyor musun?',
  lookalike: 'Kim Kendine Benziyor?',
  whowrote: 'Kim Yazdı?',
  taboo: 'Tabu',
  wavelength: 'Aynı Dalga',
  charades: 'Sessiz Sinema',
  twotruths: 'İki Doğru Bir Yalan',
};

export const DIFFICULTY_NAMES: Record<Difficulty, string> = {
  soft: 'Yumuşak',
  medium: 'Orta',
  bold: 'Cesur',
  extreme: 'Ekstrem',
};

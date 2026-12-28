import type { IconName } from './ui/scenes/pixel/icons';

export const REACTIONS = {
  laugh: { icon: 'laugh', label: 'Kahkaha' },
  flame: { icon: 'flame', label: 'Ateş' },
  heart: { icon: 'heart', label: 'Kalp' },
  clap: { icon: 'clap', label: 'Alkış' },
  wow: { icon: 'wow', label: 'Şaşkın' },
  skull: { icon: 'skull', label: 'Öldüm' },
} satisfies Record<string, { icon: IconName; label: string }>;

export type Reaction = keyof typeof REACTIONS;

export interface ReactionEvent {
  /** Artan sıra numarası. */
  n: number;
  r: Reaction;
  by: string;
}

/** Aynı oyuncunun iki tepkisi arasındaki en kısa süre. */
export const REACT_COOLDOWN_MS = 1200;
export const REACT_KEEP = 20;

// GM'in değiştirebildiği süreler (saniye). Yeni süre sıradaki turda/aşamada geçerli olur.
import { GAMES } from '../games';
import type { HostState } from './state';

export const TIMERS = {
  taboo: { label: GAMES.taboo.short, base: 60, choices: [30, 60, 90, 120] },
  charades: { label: GAMES.charades.short, base: 90, choices: [60, 90, 120, 180] },
  lookalike: { label: 'Komik karakter yapma', base: 120, choices: [60, 120, 180, 300] },
  day: { label: 'Vampir tartışması', base: 90, choices: [60, 90, 180, 300] },
} as const;

export type TimerId = keyof typeof TIMERS;

export const timeOf = (state: HostState, id: TimerId): number => state.times?.[id] ?? TIMERS[id].base;

/** "taboo:90"; yalnızca listedeki değerler kabul edilir. */
export function setTime(state: HostState, value: string): void {
  const [id = '', seconds] = value.split(':');
  if (!Object.hasOwn(TIMERS, id)) return;
  const n = Number(seconds);
  if ((TIMERS[id as TimerId].choices as readonly number[]).includes(n)) (state.times ??= {})[id as TimerId] = n;
}

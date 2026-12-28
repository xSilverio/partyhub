import { THEMES, type ThemeId } from './types';

export const THEME_NAMES: Record<ThemeId, string> = {
  neon: 'Neon',
  christmas: 'Yılbaşı',
  halloween: 'Cadılar Bayramı',
  obsidian: 'Obsidyen',
};

export function applyTheme(theme: ThemeId): void {
  if (THEMES.includes(theme)) document.documentElement.dataset.theme = theme;
}

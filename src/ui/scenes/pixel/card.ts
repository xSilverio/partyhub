// Kendi sahnesi olmayan oyunların ortak girişi: oyunun iki simgesi çarpışır, ekran camı dökülerek oyuna geçer.
import type { ThemeId, ScoreKey } from '../../../types';
import { backdrop, foreground } from './backdrop';
import { dropTitle, impact, screenCracks, shake, shatter, sparks } from './common';
import { COLORS, ICONS, type IconName } from './icons';
import { g, lerp, rect, smooth, stamp } from './kit';
import type { PixelScene } from './types';

const FLY = .5, HIT = 1.4, BREAK = 2.8, END = 4.3;

function icon(name: IconName, size: number) {
  const rows = ICONS[name], half = (rows[0]!.length * size) / 2;
  rows.forEach((row, j) =>
    [...row].forEach((k, i) => {
      const color = COLORS[k.toLowerCase()];
      if (color) rect(i * size - half, j * size - half, size, size, color);
    }),
  );
}

export function cardScene(game: ScoreKey, [first, second]: [IconName, IconName]): PixelScene {
  const world = (t: number, theme: ThemeId) => {
    backdrop(theme, t);
    foreground(theme, t);
    const k = smooth(FLY, HIT, t);
    const after = Math.max(0, t - HIT);
    // çarpışınca hafifçe geri sekip sallanırlar
    const gap = after ? 42 + Math.sin(after * 9) * 6 * Math.exp(-after * 3) : lerp(230, 20, k * k);
    stamp(() => icon(first, 5), 160 - gap, 118, 1, after ? -.18 : lerp(-2.4, 0, k));
    stamp(() => icon(second, 5), 160 + gap, 118, 1, after ? .18 : lerp(2.4, 0, k));
    impact(160, 118, after);
    sparks(160, 110, after);
    dropTitle(game, theme, t, .3);
  };
  return {
    duration: END,
    draw(t, theme) {
      if (t >= BREAK) return shatter([160, 100], t - BREAK, () => world(BREAK, theme));
      const [x, y] = shake(t, t - HIT, 5);
      g.save();
      g.translate(x, y);
      world(t, theme);
      g.restore();
      if (t > BREAK - .35) screenCracks([160, 100], t - (BREAK - .35));
    },
  };
}

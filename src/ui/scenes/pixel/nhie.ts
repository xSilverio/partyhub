// Ben Hiç: el parmak parmak sayar, avuç ekrana yapışır ve ekranı silerek oyuna geçer.
import type { ThemeId } from '../../../types';
import { backdrop, foreground } from './backdrop';
import { dropTitle, impact, shake, sparks } from './common';
import { H, W, clamp, erase, g, lerp, outlined, rect, smooth, stamp, disc } from './kit';
import { hand } from './props';
import type { PixelScene } from './types';

const COUNT = 1.1, STEP = .42, SLAP = 3.3, HIT = 3.65, WIPE = 4.4, END = 5.6;
const counted = (t: number) => Array.from({ length: 5 }, (_, i) => smooth(COUNT + i * STEP, COUNT + i * STEP + .18, t));

function world(t: number, theme: ThemeId) {
  backdrop(theme, t);
  foreground(theme, t);
  if (t < SLAP) {
    const up = smooth(0, .6, t);
    stamp(() => hand(counted(t)), 160 + Math.sin(t * 3) * 2, lerp(260, 122, up), 1.15, Math.sin(t * 2) * .05);
    const left = 5 - counted(t).filter((f) => f > .5).length;
    // sayaç noktaları
    for (let i = 0; i < 5; i++) outlined(() => disc(232 + i * 11, 96, 4, i < left ? '#ff5c74' : '#465087'));
    for (let i = 0; i < 5; i++) sparks(128 + i * 16, 80, (t - COUNT - i * STEP) * 1.4);
  }
  dropTitle('nhie', theme, t, .7);
}

/** Camda kalan avuç izi. */
function print(alpha: number) {
  g.save();
  g.globalAlpha = alpha;
  stamp(() => hand([], true), 168, 94, 1.55, -.12, '#8fb0e0');
  g.restore();
}

export const nhieScene: PixelScene = {
  duration: END,
  draw(t, theme) {
    const [sx, sy] = shake(t, t - HIT, 7);
    const wipe = smooth(WIPE, END - .2, t);
    const edge = Math.round(lerp(-70, W + 90, wipe));
    g.save();
    g.translate(sx, sy);
    world(Math.min(t, HIT), theme);
    if (t > HIT) print(.55);
    if (t >= SLAP && t < WIPE) {
      const k = clamp((t - SLAP) / (HIT - SLAP));
      const away = smooth(HIT + .25, WIPE, t);
      stamp(() => hand([]), lerp(160, 10, away), lerp(122, 100, k), lerp(1.15, 3.1, k * k) - away * .9);
    }
    impact(160, 90, t - HIT, 1.6);
    g.restore();
    if (t >= WIPE) {
      // silinen taraf saydamlaşır; avuç sınırda ilerler
      erase(() => { for (let y = 0; y < H; y += 4) rect(0, y, edge + Math.sin(y * .09) * 10 - (y - 90) * .25, 4, '#000'); });
      for (let y = 0; y < H; y += 4) rect(edge + Math.sin(y * .09) * 10 - (y - 90) * .25, y, 3, 4, '#fff');
      stamp(() => hand([]), edge - 8, 110 + Math.sin(wipe * Math.PI * 3) * 14, 2.2, .35);
    }
  },
};

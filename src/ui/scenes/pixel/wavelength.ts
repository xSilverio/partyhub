// Aynı Dalga: iki kafadan çıkan ayrı dalgalar üst üste biner, aynı düşünce belirir; dalga büyüyüp ekranı ikiye açar.
import type { ThemeId } from '../../../types';
import { backdrop, foreground } from './backdrop';
import { dropTitle, impact, shake, sparks } from './common';
import { H, W, disc, erase, g, lerp, outlined, rect, round, smooth, stamp, twinkle } from './kit';
import { CAST, person } from './people';
import type { PixelScene } from './types';

const SYNC = 1.4, OPEN = 2.8, END = 4.3;
const MID = 118;

const same = (x: number, t: number) => Math.sin(x * .085 - t * 7) * 17;

/** `join` 0: kendi ritmi, 1: ortak dalga. */
function wave(join: number, t: number, own: (x: number) => number, reach: [number, number], color: string, size: number) {
  outlined(() => {
    for (let x = Math.round(reach[0]); x < reach[1]; x += 2) rect(x, MID + lerp(own(x), same(x, t), join), 3, size, color);
  });
}

function thought(x: number, k: number, heart: boolean) {
  if (k <= 0) return;
  stamp(() => {
    round(-17, -13, 34, 26, 9, '#fff');
    disc(x < 160 ? 6 : -6, 17, 3, '#fff'); disc(x < 160 ? 9 : -9, 23, 2, '#fff');
    if (heart) { disc(-4, -3, 5, '#ff4d6d'); disc(4, -3, 5, '#ff4d6d'); for (let i = 0; i < 9; i++) rect(-8 + i, i, 17 - i * 2, 1, '#ff4d6d'); }
    else { twinkle(0, 0, 7, '#f4ac2c'); disc(0, 0, 3, '#f4ac2c'); }
  }, x, 82, k);
}

function world(t: number, theme: ThemeId) {
  backdrop(theme, t);
  foreground(theme, t);
  const grow = smooth(.35, 1.1, t), join = smooth(1.05, SYNC, t), after = t - SYNC;
  const mood = after > 0 ? 'happy' : 'idle';
  const hop = after > 0 ? Math.abs(Math.sin(t * 6)) * 3 : 0;
  person(36, 170 - hop, CAST[0]!, mood, 1);
  person(284, 170 - hop, CAST[3]!, mood, -1);
  if (after < 0) {
    wave(join, t, (x) => Math.sin(x * .16 - t * 11) * 10, [58, lerp(58, 262, grow)], '#ff5cb8', 4);
    wave(join, t, (x) => Math.sin(x * .05 + t * 5 + 2) * 20, [lerp(262, 58, grow), 262], '#3fd8ff', 4);
  } else {
    wave(1, t, () => 0, [58, 262], '#ffe27a', 6);
    for (let i = 0; i < 7; i++) twinkle(70 + ((i * 53 + Math.floor(t * 30)) % 184), MID + Math.round(same(70 + ((i * 53 + Math.floor(t * 30)) % 184), t)) - 8, 2, '#fff');
  }
  // önce farklı, sonra aynı düşünce
  thought(66, smooth(.6, .8, t), after > 0);
  thought(254, smooth(.7, .9, t), true);
  impact(160, MID, after, 1);
  sparks(160, MID, after, ['#ffe27a', '#ff5cb8', '#3fd8ff']);
  dropTitle('wavelength', theme, t, .3);
}

export const wavelengthScene: PixelScene = {
  duration: END,
  hush: OPEN + .15,
  draw(t, theme) {
    const [x, y] = shake(t, t - SYNC, 3);
    g.save();
    g.translate(x, y);
    world(Math.min(t, OPEN), theme);
    g.restore();
    if (t < OPEN) return;
    // ortak dalga genişler: iki kıyısı dalgalanan açıklıktan oyun görünür
    const k = smooth(OPEN, END - .1, t), half = k * k * 170;
    const edge = (px: number, dir: number) => MID + dir * half + same(px, OPEN) * (1 + k);
    for (let px = 0; px < W; px += 2) {
      const top = edge(px, -1), bottom = edge(px, 1);
      rect(px, top - 7, 2, bottom - top + 14, '#ffe27a');
      rect(px, top - 3, 2, bottom - top + 6, '#fff');
    }
    erase(() => { for (let px = 0; px < W; px += 2) rect(px, edge(px, -1), 2, edge(px, 1) - edge(px, -1), '#000'); });
    if (k >= 1) erase(() => rect(0, 0, W, H, '#000'));
  },
};

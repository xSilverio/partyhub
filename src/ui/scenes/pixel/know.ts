// Beni Tanıyor musun: iki arkadaşın arasında büyüyen kalp patlar, kalp biçimli pencereden oyun görünür.
import type { ThemeId } from '../../../types';
import { backdrop, foreground } from './backdrop';
import { dropTitle, shake, sparks } from './common';
import { H, W, clamp, erase, g, hash, lerp, outlined, poly, rect, round, smooth, stamp, disc, type Pt } from './kit';
import { CAST, person } from './people';
import type { PixelScene } from './types';

const MEET = 1.2, GROW = 3.1, FULL = 3.9, BURST = 4.2, END = 5.6;

const heartPath = (size: number): Pt[] => Array.from({ length: 48 }, (_, i) => {
  const a = i / 48 * Math.PI * 2;
  return [16 * Math.sin(a) ** 3 * size, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * size];
});
const heart = (x: number, y: number, size: number, c: string) => poly(heartPath(size).map(([px, py]): Pt => [x + px, y + py]), c);

function bigHeart() {
  heart(0, 0, 2, '#ff4d6d');
  heart(3, 2, 1.6, '#e8305a');
  heart(-1, -1, 1.6, '#ff4d6d');
  disc(-18, -12, 5, '#ffb0c0');
  rect(-22, -6, 3, 4, '#ffb0c0');
}

function bubble(x: number, y: number, k: number, mark: boolean) {
  if (k <= 0) return;
  outlined(() => {
    round(x - 17 * k, y - 13 * k, 34 * k, 24 * k, 9, '#fff');
    disc(x - 6, y + 16, 3, '#fff'); disc(x - 9, y + 23, 2, '#fff');
  });
  if (k < 1) return;
  if (mark) { rect(x - 4, y - 8, 8, 3, '#4a5cbc'); rect(x + 3, y - 6, 3, 5, '#4a5cbc'); rect(x - 1, y - 2, 4, 3, '#4a5cbc'); rect(x - 1, y + 4, 4, 3, '#4a5cbc'); }
  else heart(x, y - 2, .5, '#ff4d6d');
}

function world(t: number, theme: ThemeId) {
  backdrop(theme, t);
  const walk = smooth(0, MEET, t);
  // yürürken adım atarlar, buluşunca sevinçle hafifçe zıplarlar
  const step = walk < 1 && Math.floor(t * 8) % 2 === 0;
  const hop = (dir: number) => (walk < 1 ? 0 : Math.round(Math.abs(Math.sin(t * 4 + dir)) * 3));
  const mood = t > MEET + .6 ? 'happy' : 'idle';
  person(Math.round(lerp(-20, 104, walk)), 155 - hop(1), CAST[3]!, mood, 1, step);
  person(Math.round(lerp(340, 216, walk)), 155 - hop(-1), CAST[0]!, mood, -1, step);
  bubble(70, 88, smooth(MEET, MEET + .25, t), Math.floor(t * 2) % 2 === 0);
  bubble(250, 88, smooth(MEET + .3, MEET + .55, t), Math.floor(t * 2) % 2 === 1);
  for (let i = 0; i < 9; i++) {
    const k = (t * .35 + hash(i, 41)) % 1;
    if (t > MEET) heart(Math.round(120 + hash(i, 42) * 80 + Math.sin(k * 9 + i) * 5), Math.round(150 - k * 90), .25 + (i % 3) * .08, i % 2 ? '#ff4d6d' : '#ff9ab0');
  }
  foreground(theme, t);
  dropTitle('know', theme, t, .9);
}

export const knowScene: PixelScene = {
  duration: END,
  draw(t, theme) {
    if (t < BURST) {
      const [sx, sy] = shake(t, t - GROW, 3);
      g.save();
      g.translate(sx, sy);
      world(t, theme);
      if (t > MEET + .6) {
        const k = clamp((t - GROW) / (FULL - GROW));
        const beat = 1 + Math.max(0, Math.sin(t * 9)) * .12 * (1 - k);
        stamp(bigHeart, 160, lerp(116, 96, k), smooth(MEET + .6, MEET + 1, t) * beat * lerp(.8, 10, k ** 3));
      }
      g.restore();
      // tam kaplama
      g.fillStyle = `rgba(255, 77, 109, ${smooth(FULL - .15, FULL, t)})`;
      g.fillRect(0, 0, W, H);
      return;
    }
    const k = smooth(BURST, END - .2, t);
    rect(0, 0, W, H, '#ff4d6d');
    for (let i = 0; i < 40; i++) heart(Math.round(hash(i, 43) * W), Math.round(hash(i, 44) * H), .4, '#ff7a92');
    // büyüyen kalp penceresi
    const size = k * 17;
    heart(160, 90, size * 1.12, '#fff');
    erase(() => heart(160, 90, size, '#000'));
    if (k >= 1) erase(() => rect(0, 0, W, H, '#000'));
    for (let i = 0; i < 46; i++) {
      const a = hash(i, 45) * Math.PI * 2, v = 90 + hash(i, 46) * 220, since = t - BURST;
      rect(160 + Math.cos(a) * v * since, 90 + Math.sin(a) * v * since + 160 * since * since, 3 + (i % 2) * 2, 3, ['#ffd45c', '#4fd0a5', '#4da6ff', '#fff'][i % 4]!);
    }
    sparks(160, 90, t - BURST);
  },
};

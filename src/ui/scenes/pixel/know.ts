// Beni Tanıyor musun: iki arkadaşın arasında yapboz parçaları birleşir; yıldız biçimli pencereden oyun görünür.
import type { ThemeId } from '../../../types';
import { backdrop, foreground } from './backdrop';
import { dropTitle, impact, shake, sparks } from './common';
import { H, W, clamp, erase, g, hash, lerp, outlined, poly, rect, round, smooth, stamp, disc, twinkle, type Pt } from './kit';
import { CAST, person } from './people';
import { puzzle } from './props';
import type { PixelScene } from './types';

const MEET = 1.2, GROW = 3.1, FULL = 3.9, BURST = 4.2, END = 5.6;

function bubble(x: number, y: number, k: number, mark: boolean) {
  if (k <= 0) return;
  outlined(() => {
    round(x - 17 * k, y - 13 * k, 34 * k, 24 * k, 9, '#fff');
    disc(x - 6, y + 16, 3, '#fff'); disc(x - 9, y + 23, 2, '#fff');
  });
  if (k < 1) return;
  if (mark) { rect(x - 4, y - 8, 8, 3, '#4a5cbc'); rect(x + 3, y - 6, 3, 5, '#4a5cbc'); rect(x - 1, y - 2, 4, 3, '#4a5cbc'); rect(x - 1, y + 4, 4, 3, '#4a5cbc'); }
  else { twinkle(x, y - 1, 7, '#f4ac2c'); disc(x, y - 1, 3, '#f4ac2c'); }
}

const star = (r: number, turn: number, c: string) => poly(Array.from({ length: 10 }, (_, i): Pt => {
  const a = i / 10 * Math.PI * 2 - Math.PI / 2 + turn * .6, d = i % 2 ? r * .5 : r;
  return [160 + Math.cos(a) * d, 90 + Math.sin(a) * d];
}), c);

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
    if (t > MEET) twinkle(Math.round(120 + hash(i, 42) * 80 + Math.sin(k * 9 + i) * 5), Math.round(150 - k * 90), 2 + (i % 3), i % 2 ? '#ffd45c' : '#8cf0e0');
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
        // iki parça yanlardan gelip "tık" diye birleşir, sonra ekranı kaplar
        const k = clamp((t - GROW) / (FULL - GROW));
        const join = smooth(MEET + .8, GROW - .25, t), y = lerp(116, 96, k), size = lerp(1.1, 7, k ** 3);
        const gap = lerp(70, 0, join * join);
        for (const side of [-1, 1] as const) stamp(() => puzzle(side), 160 + side * gap, y, smooth(MEET + .6, MEET + 1, t) * size);
        impact(160, y, t - (GROW - .25), .5);
      }
      g.restore();
      // tam kaplama
      g.fillStyle = `rgba(74, 66, 196, ${smooth(FULL - .15, FULL, t)})`;
      g.fillRect(0, 0, W, H);
      return;
    }
    const k = smooth(BURST, END - .2, t);
    rect(0, 0, W, H, '#4a42c4');
    for (let i = 0; i < 40; i++) twinkle(Math.round(hash(i, 43) * W), Math.round(hash(i, 44) * H), 2, '#8c86ee');
    // büyüyen yıldız penceresi
    const size = k * 420;
    star(size * 1.06 + 4, k, '#fff');
    erase(() => star(size, k, '#000'));
    if (k >= 1) erase(() => rect(0, 0, W, H, '#000'));
    for (let i = 0; i < 46; i++) {
      const a = hash(i, 45) * Math.PI * 2, v = 90 + hash(i, 46) * 220, since = t - BURST;
      rect(160 + Math.cos(a) * v * since, 90 + Math.sin(a) * v * since + 160 * since * since, 3 + (i % 2) * 2, 3, ['#ffd45c', '#4fd0a5', '#4da6ff', '#fff'][i % 4]!);
    }
    sparks(160, 90, t - BURST);
  },
};

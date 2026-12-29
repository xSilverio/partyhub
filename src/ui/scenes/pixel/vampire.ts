// Vampir Köylü: gün batar, köye gece çöker; vampir bir anda ekrana fırlar, tüm ekranı ağzına alır; çeneler açılınca oyun görünür.
import type { ThemeId } from '../../../types';
import { backdrop, foreground } from './backdrop';
import { dropTitle, shake } from './common';
import { H, W, clamp, disc, g, line, lerp, oval, outlined, poly, rect, round, smooth, stamp, twinkle } from './kit';
import { vampire } from './props';
import type { PixelScene } from './types';

const RISE = 1.4, LEAP = 3.0, BITE = 3.45, SHUT = 4.1, OPEN = 4.6, END = 5.6;

function house(x: number, base: number, w: number, h: number, t: number, seed: number) {
  outlined(() => {
    rect(x, base - h, w, h, '#5a4a7a');
    rect(x + w - 6, base - h, 6, h, '#453862');
    poly([[x - 4, base - h], [x + w / 2, base - h - 18], [x + w + 4, base - h]], '#8c3f5c');
    rect(x + w - 10, base - h - 16, 5, 10, '#453862');
    const lit = Math.sin(t * 2 + seed) > -.7 && t < RISE + .4;
    for (const wx of [x + 5, x + w - 15]) { rect(wx, base - h + 6, 8, 8, lit ? '#ffd45c' : '#1a1230'); rect(wx + 3, base - h + 6, 1, 8, '#453862'); }
    round(x + w / 2 - 4, base - 12, 9, 12, 3, '#2a1c42');
  });
  for (let i = 0; i < 4; i++) {
    const k = (t * .4 + i / 4 + seed * .1) % 1;
    disc(x + w - 8 + k * 14 + Math.sin(k * 8) * 2, base - h - 18 - k * 26, Math.round(1 + k * 3), k < .5 ? '#b8a8d8' : '#8a7ab0');
  }
}

function bat(x: number, y: number, t: number, size: number) {
  const flap = Math.floor(t * 10 + x) % 2 ? -5 : 2;
  poly([[x, y], [x - 6 * size, y + flap * size], [x - 11 * size, y + 2], [x - 6 * size, y + 2], [x - 3, y + 5], [x, y + 3], [x + 3, y + 5], [x + 6 * size, y + 2], [x + 11 * size, y + 2], [x + 6 * size, y + flap * size]], '#12081e');
  rect(x - 2, y + 1, 1, 1, '#ff4050'); rect(x + 1, y + 1, 1, 1, '#ff4050');
}

/** Ağzın içi: `k` 0 → küçük elips, 1 → tüm ekranı yutar. `split` çenelerin açılması. */
function maw(k: number, split: number) {
  const cx = 160, cy = 94;
  if (split <= 0) {
    oval(cx, cy, Math.round(lerp(18, 340, k)), Math.round(lerp(10, 220, k)), '#8c1030');
    oval(cx, cy + 4, Math.round(lerp(14, 300, k)), Math.round(lerp(7, 196, k)), '#4a0620');
    oval(cx, cy + 10, Math.round(lerp(6, 120, k)), Math.round(lerp(3, 76, k)), '#24020f');
    // dil
    oval(cx, Math.round(cy + lerp(6, 92, k)), Math.round(lerp(8, 74, k)), Math.round(lerp(3, 24, k)), '#d9426a');
    line([cx, cy + lerp(6, 74, k)], [cx, cy + lerp(8, 104, k)], '#a82450', 2);
  }
  // çeneler: üst yukarı, alt aşağı kayar; aradaki boşluk ortadan açılır
  const lift = split * 130;
  if (split > 0) {
    rect(0, 0, W, cy - lift, '#3a0418');
    rect(0, cy + lift, W, H - cy - lift, '#3a0418');
  }
  const gap = lerp(8, 70, k);
  const upper = cy - gap - lift, lower = cy + gap + lift;
  const jaw = (edge: number, dir: 1 | -1) => {
    outlined(() => {
      for (let x = 0; x <= W; x += 40) disc(x + 20, edge - dir * 4, 24, '#c42a50');
      rect(0, Math.min(edge - dir * 6, edge - dir * 30), W, 24, '#c42a50');
      for (let x = -4; x < W; x += 34) {
        const fang = x === 64 || x === 234;
        const len = lerp(6, fang ? 62 : 24, k);
        poly([[x + 4, edge - dir * 2], [x + 30, edge - dir * 2], [x + 22, edge + dir * len * .6], [x + 17, edge + dir * len], [x + 12, edge + dir * len * .6]], '#fff6ee');
        poly([[x + 18, edge - dir * 2], [x + 30, edge - dir * 2], [x + 22, edge + dir * len * .6], [x + 17, edge + dir * len]], '#e8d4d8');
      }
    }, '#24020f');
  };
  if (k > .35) { jaw(upper, 1); jaw(lower, -1); }
}

function world(t: number, theme: ThemeId) {
  const since = t - LEAP;
  backdrop(theme, t);
  // gün batımı: güneş evlerin arkasına inerken gökyüzü geceye döner
  const day = 1 - smooth(.35, RISE - .1, t);
  if (day > 0) {
    g.fillStyle = `rgba(255, 176, 84, ${day * .72})`;
    g.fillRect(0, 0, W, H);
    const sunY = lerp(150, 74, day);
    g.save();
    g.beginPath();
    g.rect(0, 0, W, 132); // ufkun altında kalan yanı görünmez
    g.clip();
    disc(166, sunY, 22, '#ffe27a');
    disc(166, sunY, 17, '#fff8d8');
    g.restore();
  }
  house(92, 140, 34, 28, t, 1);
  house(198, 137, 38, 30, t, 4);
  // ışık söner: vampir yaklaşırken gökyüzü kararır
  g.fillStyle = `rgba(20, 0, 30, ${smooth(RISE - .5, RISE + .3, t) * .45})`;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 12; i++) {
    const k = (t * (.25 + (i % 3) * .08) + i * .173) % 1;
    if (t > .3 + i * .05) bat(Math.round((i % 2 ? k : 1 - k) * 380 - 30), Math.round(36 + ((i * 37) % 70) + Math.sin(k * 14 + i) * 9), t, i % 4 ? 1 : 2);
  }
  // topraktan yükselen vampir
  if (t > RISE && t < LEAP) {
    const k = smooth(RISE, RISE + .7, t);
    stamp(() => vampire(smooth(2.5, LEAP, t), Math.sin(t * 5)), 160, lerp(196, 112, k), 1.1);
    if (k < 1) for (let i = 0; i < 14; i++) disc(130 + ((i * 41) % 62), 150 - ((t * 60 + i * 13) % 24), 2, '#8a7ab0');
    else twinkle(152, 100, Math.floor(t * 8) % 2 ? 3 : 1, '#fff');
  }
  foreground(theme, t);
  dropTitle('vampire', theme, t, RISE + .5);
  if (since > 0) {
    // ani sıçrayış
    const k = clamp(since / (BITE - LEAP));
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * Math.PI * 2 + Math.floor(t * 15) * .1;
      line([160 + Math.cos(a) * 80, 90 + Math.sin(a) * 60], [160 + Math.cos(a) * 240, 90 + Math.sin(a) * 180], '#ffd8e0', i % 3 ? 1 : 2);
    }
    stamp(() => vampire(1, Math.sin(t * 5)), 160, lerp(112, 66, k), lerp(1.1, 6.5, k * k));
  }
}

export const vampireScene: PixelScene = {
  duration: END,
  draw(t, theme) {
    if (t >= OPEN) {
      // çeneler açılır, arkası saydam: oyun ekranı görünür
      maw(1, smooth(OPEN, END - .2, t));
      return;
    }
    const [sx, sy] = shake(t, t - LEAP, 5);
    g.save();
    g.translate(sx, sy);
    world(Math.min(t, BITE), theme);
    if (t > BITE - .15) maw(smooth(BITE - .15, SHUT, t), 0);
    g.restore();
    if (t > SHUT) {
      // yutkunma: tam karanlık
      g.fillStyle = `rgba(36, 2, 15, ${smooth(SHUT, OPEN - .1, t)})`;
      g.fillRect(0, 0, W, H);
    }
  },
};

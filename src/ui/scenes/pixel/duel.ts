// Düello: iki rakip karşı karşıya gelir, kılıçlar çarpışır, ortada VS belirir; ekran çapraz kesilir ve iki yarı ayrılarak oyunu açar.
import type { ThemeId } from '../../../types';
import { backdrop, foreground } from './backdrop';
import { dropTitle, impact, shake, sparks } from './common';
import { H, W, clamp, g, into, layer, lerp, line, poly, rect, round, smooth, stamp, disc, type Ctx, type Pt } from './kit';
import { CAST, person } from './people';
import { textAt } from './title';
import type { PixelScene } from './types';

const CLASH = 1.3, SLASH = 3.6, SPLIT = 4.0, END = 5.4;

/** Ucu yukarıda kılıç; (0,0) kabzanın biraz üstü. */
function sword(wrap: string) {
  poly([[-7, 8], [-7, -52], [0, -66], [7, -52], [7, 8]], '#cfd8f4');
  poly([[0, -66], [7, -52], [7, 8], [0, 8]], '#8f9ddc');
  line([-4, -50], [-4, 4], '#fff', 2);
  round(-18, 6, 37, 8, 3, '#ffd45c');
  rect(-4, 14, 9, 18, wrap);
  for (let y = 16; y < 32; y += 5) rect(-4, y, 9, 2, '#1a1c4a');
  disc(0, 35, 5, '#ffd45c');
}

function world(t: number, theme: ThemeId) {
  const [sx, sy] = shake(t, t - CLASH, 6);
  g.save();
  g.translate(sx, sy);
  backdrop(theme, t);
  foreground(theme, t);
  const k = clamp(t / CLASH) ** 2;
  const rock = t > CLASH ? Math.sin((t - CLASH) * 14) * Math.exp(-(t - CLASH) * 4) * .15 : 0;
  stamp(() => sword('#c4243c'), lerp(-40, 138, k), 118, 1.25, lerp(-2.4, .72, k) + rock);
  stamp(() => sword('#3a6ae8'), lerp(360, 182, k), 118, 1.25, lerp(2.4, -.72, k) - rock);
  // rakipler iki uçtan koşup yüz yüze gelir
  const run = smooth(.1, 1.1, t), step = run < 1 && Math.floor(t * 9) % 2 === 0;
  const mood = t > CLASH ? 'shock' : 'idle';
  person(lerp(-30, 42, run), 172, CAST[0]!, mood, 1, step);
  person(lerp(350, 278, run), 172, CAST[3]!, mood, -1, step);
  const vs = smooth(CLASH + .1, CLASH + .3, t);
  if (vs > 0) {
    stamp(() => {
      disc(0, 0, 24, '#ffd45c');
      disc(0, 0, 20, '#1a1c4a');
      textAt('VS', 0, -10, 3, '#fff');
    }, 160, 106, lerp(1.8, 1, vs));
  }
  impact(160, 90, t - CLASH, 1.2);
  sparks(160, 90, t - CLASH, ['#fff', '#ffd45c', '#ff8a3a']);
  dropTitle('duel', theme, t, CLASH + .3);
  g.restore();
}

/** Kesik: sol alttan sağ üste. */
const A: Pt = [0, 150], B: Pt = [320, 30];
let shot: Ctx;

export const duelScene: PixelScene = {
  duration: END,
  draw(t, theme) {
    if (t < SPLIT) {
      world(t, theme);
      if (t > SLASH) {
        const k = smooth(SLASH, SLASH + .18, t);
        const end: Pt = [lerp(A[0], B[0], k), lerp(A[1], B[1], k)];
        line(A, end, '#ffd45c', 6);
        line([A[0], A[1] + 2], [end[0], end[1] + 2], '#fff', 3);
      }
      return;
    }
    shot ??= layer();
    shot.clearRect(0, 0, W, H);
    into(shot, () => world(SPLIT, theme));
    const k = smooth(SPLIT, END - .1, t) ** 1.5;
    const halves: [Pt[], number][] = [[[[0, 0], [W, 0], B, A], -1], [[A, B, [W, H], [0, H]], 1]];
    for (const [shape, dir] of halves) {
      g.save();
      g.translate(dir * 80 * k, dir * 200 * k);
      g.save();
      g.beginPath();
      shape.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.clip();
      g.drawImage(shot.canvas, 0, 0);
      g.restore();
      line(A, B, '#fff', 2);
      g.restore();
    }
  },
};

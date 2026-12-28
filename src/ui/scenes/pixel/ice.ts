// Ice Breaker: tokmak buzu kırar, bir parça kameraya fırlayıp camı çatlatır, cam dökülür.
import type { ThemeId } from '../../../types';
import { backdrop, foreground } from './backdrop';
import { dropTitle, impact, screenCracks, shake, shatter, sparks } from './common';
import { clamp, dither, g, hash, lerp, line, move, outlined, poly, rect, round, smooth, stamp, twinkle, disc, type Pt } from './kit';
import type { PixelScene } from './types';

const HIT = 1.6, BREAK = 1.95, THROW = 3.1, CRACK = 3.55, FALL = 4.25, END = 5.6;
const IMPACT: Pt = [163, 106];
const LENS: Pt = [172, 92];
const CUBE = { x: 134, y: 110, w: 46, h: 42 };
const EDGE = '#2b3f80';

function iceGround() {
  dither(160, 153, 48, 10, '#bfeefb', 3);
  dither(178, 154, 46, 7, '#8f9ddc');
  poly([[136, 150], [182, 150], [196, 143], [198, 148], [182, 155], [138, 155]], '#8f9ddc');
}

function cube(squash: number) {
  const w = Math.round(CUBE.w * (1 + squash)), h = Math.round(CUBE.h * (1 - squash));
  const x = 157 - (w >> 1), y = CUBE.y + CUBE.h - h, b = y + h, dx = 14, dy = -10, r = x + w;
  outlined(() => {
    poly([[r - 1, y + 2], [r + dx - 2, y + dy + 1], [r + dx, y + dy + 4], [r + dx, b + dy - 3], [r - 1, b - 1]], '#4a78bd');
    poly([[r - 1, y + h * .62], [r + dx, y + h * .46], [r + dx, b + dy - 3], [r - 1, b - 1]], '#5563ac');
    poly([[x + 2, y + 1], [x + dx, y + dy], [r + dx - 3, y + dy], [r + dx, y + dy + 2], [r - 1, y + 2]], '#d5f1ff');
    poly([[x + 4, y], [x + dx + 1, y + dy + 1], [x + dx + 20, y + dy + 1], [x + 16, y]], '#f4fdff');
    round(x, y, w, h, 4, '#92cdef');
    rect(x, y + h * .42, w, h * .34, '#77b4e4');
    rect(x, y + h * .76, w, h * .24 - 3, '#6293d2');
    round(x, b - 6, w, 6, 3, '#6293d2');
    line([x + dx, y + 2], [x + dx, b + dy - 1], '#b8e2f8');
    line([x + dx, b + dy], [r - 2, b + dy], '#a3d3f3');
    line([x + 2, b - 3], [x + dx, b + dy], '#a3d3f3');
    poly([[x + w * .34, b - 7], [x + w * .66, y + 9], [x + w * .76, y + 9], [x + w * .44, b - 7]], '#a9daf4');
    poly([[x + w * .54, b - 7], [x + w * .8, y + h * .34], [x + w * .84, y + h * .34], [x + w * .58, b - 7]], '#a9daf4');
    rect(x + 2, y + 1, w - 4, 1, '#fff'); rect(x + 1, y + 4, 2, h * .5, '#e8fbff');
    rect(x + 6, y + 5, 9, 2, '#fff'); rect(x + 6, y + 7, 2, 7, '#fff');
    rect(x + 4, b - 3, w - 8, 1, '#c8f0ff');
    line([r + dx - 1, y + dy + 4], [r + dx - 1, b + dy - 4], '#e3a8d8');
    twinkle(r - 6, y + 6, 3, '#fff');
  }, EDGE);
}

const COLS = 3, ROWS = 3;
const grid: Pt[][] = Array.from({ length: ROWS + 1 }, (_, r) => Array.from({ length: COLS + 1 }, (_, c) => [
  CUBE.x + (CUBE.w * c) / COLS + (c > 0 && c < COLS ? (hash(r, c) - .5) * 10 : 0),
  CUBE.y + (CUBE.h * r) / ROWS + (r > 0 && r < ROWS ? (hash(c, r + 7) - .5) * 10 : 0),
] as Pt));
const dist = (p: Pt) => Math.hypot(p[0] - IMPACT[0], p[1] - IMPACT[1]);
const cracks: [Pt, Pt][] = [];
for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
  if (c < COLS && r > 0 && r < ROWS) cracks.push([grid[r]![c]!, grid[r]![c + 1]!]);
  if (r < ROWS && c > 0 && c < COLS) cracks.push([grid[r]![c]!, grid[r + 1]![c]!]);
}
cracks.forEach((e) => dist(e[1]) < dist(e[0]) && e.reverse());

const shards = Array.from({ length: ROWS * COLS }, (_, i) => {
  const r = Math.floor(i / COLS), c = i % COLS;
  const q = [grid[r]![c]!, grid[r]![c + 1]!, grid[r + 1]![c + 1]!, grid[r + 1]![c]!];
  const x = q.reduce((s, p) => s + p[0], 0) / 4, y = q.reduce((s, p) => s + p[1], 0) / 4;
  const local = q.flatMap((p, k) => [q[(k + 3) % 4]!, q[(k + 1) % 4]!].map((n): Pt => [lerp(p[0], n[0], .2) - x, lerp(p[1], n[1], .2) - y]));
  const side = x < 160 ? -1 : 1;
  return { local, x, y, i, floor: 146 + ((i * 13) % 28), vx: (x - 157) * 3 + side * (5 + hash(i, 31) * 60), vy: -(40 + hash(i, 32) * 75), spin: side * (2 + hash(i, 33) * 4) };
}).sort((a, b) => a.floor - b.floor);
type Shard = (typeof shards)[number];

function body(pts: Pt[], light: string, low: number) {
  poly(pts.map((p): Pt => [p[0] + 4, p[1] - 3]), '#4a78bd');
  poly(pts, light);
  poly(pts.map((p): Pt => [p[0], Math.max(p[1], low)]), '#72a8de');
}

function place(s: Shard, t: number) {
  const grav = 300, rest = s.floor - 6;
  const land = (-s.vy + Math.sqrt(s.vy * s.vy + 2 * grav * Math.max(rest - s.y, 0))) / grav;
  const air = Math.min(t, land), after = Math.max(t - land, 0);
  const x = s.x + s.vx * (air + ((1 - Math.exp(-after * 5)) / 5) * .5);
  const bounce = after > 0 && after < .3 ? Math.sin((after / .3) * Math.PI) * 6 : 0;
  const y = t < land ? s.y + s.vy * t + (grav * t * t) / 2 : rest - bounce;
  return { x, y, a: t < land ? s.spin * t * (1 - t / land) : 0, k: lerp(1, .8 + (s.floor - 146) / 70, smooth(0, land, t)), rest };
}

function shard(s: Shard, t: number) {
  const { x, y, a, k, rest } = place(s, t);
  const near = clamp(1 - (rest - y) / 60);
  if (near > 0) dither(Math.round(x + 5), s.floor + 1, Math.round(11 * near), 2, '#8f9ddc', 1);
  const pts = move(s.local, x, y, a, k);
  outlined(() => {
    body(pts, ['#92cdef', '#84c2ea', '#9fd5f3'][s.i % 3]!, y + 1);
    line([x - 4, y - 4], [x + 3, y - 4], '#f4fdff', 2);
    rect(x - 5, y - 2, 1, 3, '#fff');
  }, EDGE);
}

/** Kameraya uçan parça: kendi etrafında dönerek büyür. */
function flying(t: number) {
  const s = shards[shards.length - 1]!;
  const from = place(s, THROW - BREAK);
  const k = clamp((t - THROW) / (CRACK - THROW));
  stamp(() => {
    const pts = move(s.local, 0, 0, 0, 1.3);
    body(pts, '#9fd5f3', 1);
    line([-6, -5], [3, -5], '#fff', 2);
    rect(-7, -3, 1, 5, '#fff');
  }, lerp(from.x, LENS[0], k), lerp(from.y, LENS[1], k) - Math.sin(k * Math.PI) * 45, 1 + k ** 3 * 9, k * 2.6, EDGE);
}

function hammer(t: number) {
  let angle = 8, px = lerp(385, 241, smooth(.1, .9, t));
  if (t > .9) angle = lerp(8, 34, smooth(.9, 1.35, t));
  if (t > 1.35) angle = lerp(34, -80, clamp((t - 1.35) / (HIT - 1.35)) ** 3);
  if (t > HIT) angle = lerp(-80, -62, smooth(HIT, HIT + .35, t));
  if (t > 2.3) { angle = lerp(-62, -5, smooth(2.3, 3.1, t)); px = lerp(241, 400, smooth(2.5, 3.1, t)); }
  if (px > 380) return;
  const a = (angle * Math.PI) / 180, L = 76, py = 90;
  const at = (x: number, y: number): Pt => [px + x * Math.cos(a) + y * Math.sin(a), py + x * Math.sin(a) - y * Math.cos(a)];
  const box = (x0: number, y0: number, x1: number, y1: number, c: string, k = 3) =>
    poly([at(x0 + k, y0), at(x1 - k, y0), at(x1, y0 + k), at(x1, y1 - k), at(x1 - k, y1), at(x0 + k, y1), at(x0, y1 - k), at(x0, y0 + k)], c);
  outlined(() => {
    for (let i = 0; i < 12; i++) box(-6, -14 + i * 7.5, 6, -14 + (i + 1) * 7.5, i % 2 ? '#d9344a' : '#fff4e6', 0);
    const [kx, ky] = at(0, -16);
    disc(Math.round(kx), Math.round(ky), 7, '#ffd45c');
  });
  outlined(() => {
    box(-22, L - 15, 22, L + 15, '#ff5c74', 1);
    box(-22, L - 15, 22, L - 6, '#d9346a', 1);
    box(-15, L + 6, 12, L + 10, '#ff9db0', 1);
    for (const x of [-32, 18]) {
      box(x, L - 21, x + 14, L + 21, '#ffd45c', 5);
      box(x + 9, L - 16, x + 13, L + 16, '#f0a63a', 1);
      box(x + 3, L + 4, x + 6, L + 16, '#fff', 0);
    }
  });
}

/** Cam kırılmadan önceki her şey. */
function world(t: number, theme: ThemeId) {
  const since = t - HIT, broken = t >= BREAK;
  const [sx, sy] = shake(t, since);
  g.save();
  g.translate(sx, sy);
  backdrop(theme, t);
  if (!broken) {
    iceGround();
    cube(since > 0 ? Math.sin(clamp(since / .22) * Math.PI) * .08 : 0);
    if (since > 0) for (const [a, b] of cracks) {
      const k = clamp((since / (BREAK - HIT)) * 1.5 - dist(a) / 80) * 3;
      if (k <= 0) continue;
      const end: Pt = [lerp(a[0], b[0], Math.min(k, 1)), lerp(a[1], b[1], Math.min(k, 1))];
      line([a[0] + 1, a[1] + 1], [end[0] + 1, end[1] + 1], EDGE);
      line(a, end, '#fff');
    }
  } else {
    dither(158, 156, 40, 8, '#bfeefb', 3);
    for (const s of shards) if (t < THROW || s !== shards[shards.length - 1]) shard(s, t - BREAK);
  }
  hammer(t);
  impact(IMPACT[0], IMPACT[1], since);
  sparks(IMPACT[0], IMPACT[1], since);
  foreground(theme, t);
  dropTitle('ice_breaker', theme, t, BREAK + .2);
  g.restore();
}

export const iceScene: PixelScene = {
  duration: END,
  cues: [[HIT - .25, 'whoosh'], [HIT, 'hit'], [BREAK, 'iceBreak'], [THROW, 'whoosh'], [CRACK, 'crack'], [FALL, 'glass']],
  draw(t, theme) {
    const frame = () => {
      const at = Math.min(t, FALL);
      world(at, theme);
      if (at >= THROW) flying(Math.min(at, CRACK));
      if (at >= CRACK) screenCracks(LENS, at - CRACK);
    };
    if (t < FALL) {
      const [sx, sy] = shake(t, t - CRACK, 6);
      g.save();
      g.translate(sx, sy);
      frame();
      g.restore();
    } else shatter(LENS, t - FALL, frame);
  },
};

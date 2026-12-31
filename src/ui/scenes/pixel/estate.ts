// Mahalle Kimin?: katlı oyun tahtası düşüp açılır, evler tahtadan fırlar, karakterler kareden kareye zıplar, zarlar
// yuvarlanıp 6-6 gelir. Sonda ekran karelere bölünür, kareler sırayla dönüp altındaki tahtayı açar.
import { STREETS } from '../../../estate';
import type { ThemeId } from '../../../types';
import { building, die } from '../../estate/art';
import { backdrop, foreground } from './backdrop';
import { dropTitle, impact, shake, sparks } from './common';
import { H, INK, W, clamp, dither, g, into, layer, lerp, line, poly, rect, smooth, type Ctx, type Pt } from './kit';
import { CAST, portrait, type Look } from './people';
import type { PixelScene } from './types';

const DROP = .45, OPEN = 1.05, POPS = [1.2, 1.4, 1.6, 1.8], HOPS = [2.0, 2.24, 2.48, 2.72], THROW = 2.6, BOUNCES = [2.95, 3.25, 3.45], SETTLE = 3.6, FLIP = 4.7, END = 5.9;
const NX = 9, NY = 5;

/** Yatık duran tahtada bir nokta; u soldan sağa, v arkadan öne. */
const flat = (u: number, v: number): Pt => [lerp(lerp(72, 248, u), lerp(18, 302, u), v), lerp(94, 169, v ** 1.15)];
/** Tahtada yürüyen dört taş; partide oyuncuların kendi karakterleri, eksik kalan hazır kadrodan. */
let tokens = CAST;
export const walkAs = (looks: Look[]) => void (tokens = [...looks, ...CAST]);

const TINTS = ['#3ee08a', ...STREETS.map((s) => s.color), '#e8384c', '#f4b42c'];
type Place = (u: number, v: number) => Pt;
/** Tahtanın `from`-`to` arası yüzü: kenarda renkli kareler, ortada çim. `at` yerleştirir; kapak dönerken eğiktir. */
function face(from: number, to: number, at: Place = flat) {
  const quad = (u: number, v: number, w: number, h: number): Pt[] => [at(u, v), at(u + w, v), at(u + w, v + h), at(u, v + h)];
  poly(quad(from, 0, to - from, 1), '#f4e4c0');
  for (let c = 0; c < NX; c++) for (let r = 0; r < NY; r++) {
    if (c > 0 && c < NX - 1 && r > 0 && r < NY - 1) continue;
    const u = c / NX;
    if (u + 1 / NX < from + .01 || u > to - .01) continue;
    const a = Math.max(from, u), w = Math.min(to, u + 1 / NX) - a;
    poly(quad(a, r / NY, w, 1 / NY), INK);
    poly(quad(a + .006, r / NY + .02, w - .012, 1 / NY - .04), '#fff6dc');
    poly(quad(a + .006, r / NY + .02, w - .012, .06), TINTS[(c * 3 + r * 5) % TINTS.length]!);
  }
  const a = Math.max(from, 1 / NX), b = Math.min(to, 1 - 1 / NX);
  if (b > a) poly(quad(a, 1 / NY, b - a, 1 - 2 / NY), '#8ccf6a');
}

function board(t: number) {
  const fall = Math.round(-150 * (1 - clamp(t / DROP) ** 2));
  const turn = smooth(DROP + .12, OPEN, t) * Math.PI;
  g.save();
  g.translate(0, fall);
  if (t >= DROP) dither(160, 170, 146, 6, INK);
  // kalınlık
  const at = flat;
  const wide = turn >= Math.PI ? 1 : .5;
  poly([at(0, 1), at(wide, 1), [at(wide, 1)[0], 174], [at(0, 1)[0], 174]], '#7a4a2c');
  face(0, wide);
  if (turn < Math.PI) {
    // kapak: ortadaki kattan kalkıp sağa yatar
    const lid = (u: number, v: number): Pt => { const [x, y] = flat(.5 + (u - .5) * -Math.cos(turn), v); return [x, y - Math.sin(turn) * 62 * (u - .5) * 2]; };
    const back: Pt[] = [lid(.5, 0), lid(1, 0), lid(1, 1), lid(.5, 1)];
    poly(back.map(([x, y]): Pt => [x, y + 2]), INK);
    if (turn > Math.PI / 2) face(.5, 1, lid);
    else {
      // kapak resmi: altın çerçevede ev; kapak ters durduğu için u sağdan sola
      const m = (pts: Pt[]) => pts.map(([u, v]) => lid(1 - u / 2, v));
      poly(back, '#c4384c');
      poly(m([[.12, .1], [.88, .1], [.88, .9], [.12, .9]]), '#ffd45c'); poly(m([[.16, .14], [.84, .14], [.84, .86], [.16, .86]]), '#8c1c38');
      poly(m([[.5, .22], [.76, .48], [.24, .48]]), '#ffd45c'); poly(m([[.32, .5], [.68, .5], [.68, .78], [.32, .78]]), '#fff6dc'); poly(m([[.44, .6], [.56, .6], [.56, .78], [.44, .78]]), '#8c1c38');
      line(back[0]!, back[3]!, '#7a1c30', 2);
    }
  }
  g.restore();
}

const SHOPS = [['Simitçi', 0, 0], ['Sinema', 2, 1], ['Karaoke', 3, 2], ['Gökdelen', 4, 2]] as const;
/** Evler tahtanın içinden zıplayarak çıkar. */
function shops(t: number, theme: ThemeId) {
  SHOPS.forEach(([name, street, level], i) => {
    const since = t - POPS[i]!;
    if (since <= 0) return;
    const [x, y] = flat(.25 + i * .167, .5), k = clamp(since / .22);
    const rise = Math.round((1 - k) * 46 - Math.sin(k * Math.PI) * 8);
    g.save();
    g.beginPath(); g.rect(0, 0, W, Math.round(y) + 1); g.clip();
    building(name, Math.round(x), Math.round(y) + rise, level, street, theme);
    g.restore();
    // toz
    if (since < .35) for (const s of [-1, 1]) rect(x + s * (16 + since * 50), y - 3 - since * 14, 4, 3, '#fff6dc');
  });
}

function walkers(t: number) {
  for (let i = 0; i < 4; i++) {
    const hops = HOPS.reduce((n, hop) => n + clamp((t - hop - i * .05) / .2), 0);
    const u = .11 + (3 - i) * .105 + hops * .105 - .42 - (t < HOPS[0]! ? (1 - smooth(1.5, 2, t)) * .4 : 0);
    const [x, y] = flat(u, .93), lift = Math.abs(Math.sin((hops % 1) * Math.PI)) * 13 + (t > SETTLE ? Math.abs(Math.sin((t - SETTLE) * 9 + i)) * 7 : 0);
    if (x < -20) continue;
    dither(Math.round(x), Math.round(y), 9, 2, INK);
    g.drawImage(portrait(tokens[i]!, t > SETTLE ? 'happy' : 'idle', 1, hops % 1 > 0), Math.round(x) - 16, Math.round(y - lift) - 42, 32, 44);
  }
}

function dice(t: number) {
  if (t < THROW) return;
  const marks = [THROW, ...BOUNCES, SETTLE];
  for (const i of [0, 1]) {
    const u = clamp((t - THROW) / (SETTLE - THROW)), ease = 1 - (1 - u) ** 2;
    const x = lerp(-50 - i * 50, 214 + i * 48, ease);
    const n = marks.findIndex((m, k) => k > 0 && t < m), a = marks[n - 1] ?? SETTLE, b = marks[n] ?? SETTLE + 1;
    const y = (i ? 140 : 132) - (n > 0 ? Math.sin(clamp((t - a) / (b - a)) * Math.PI) * [0, 74, 34, 16, 6][n]! : 0);
    dither(Math.round(x), i ? 163 : 155, 18, 4, INK);
    die(x, y, u > .9 ? 6 : 1 + ((Math.floor(t * 15) * (i ? 5 : 3) + i) % 6), (1 - ease) * (11 + i * 3), 1.7);
  }
}

/** Kazanan zardan fışkıran altınlar. */
function coins(since: number) {
  if (since <= 0 || since > 1.3) return;
  for (let i = 0; i < 16; i++) {
    const v = 40 + (i * 37) % 110, a = -Math.PI * (.2 + ((i * .618) % 1) * .6);
    const x = 238 + Math.cos(a) * v * since, y = 128 + Math.sin(a) * (v + 50) * since + 190 * since * since;
    const w = [6, 4, 2, 4][Math.floor(since * 15 + i) % 4]!;
    rect(x - w / 2 - 1, y - 4, w + 2, 8, INK); rect(x - w / 2, y - 3, w, 6, '#ffd23d'); rect(x - w / 2, y - 3, 1, 6, '#fff1a8');
  }
}

function world(t: number, theme: ThemeId) {
  const [sx, sy] = shake(t, t - DROP, 4), [dx, dy] = shake(t, t - SETTLE, 4);
  g.save();
  g.translate(sx + dx, sy + dy);
  backdrop(theme, t);
  foreground(theme, t);
  board(t);
  if (t >= DROP && t < DROP + .4) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) rect(160 + s * (110 + (t - DROP) * 90 + i * 9), 164 - i * 3 - (t - DROP) * 22, 6 - i, 4, '#fff6dc');
  shops(t, theme);
  walkers(t);
  impact(238, 130, t - SETTLE, .9);
  dice(t);
  coins(t - SETTLE);
  sparks(238, 118, t - SETTLE, ['#fff', '#ffd45c', '#3ee08a']);
  dropTitle('estate', theme, t, 1.15);
  g.restore();
}

const CW = 32, CH = 30;
let shot: Ctx;
export const estateScene: PixelScene = {
  duration: END,
  draw(t, theme) {
    if (t < FLIP) return world(t, theme);
    shot ??= layer();
    shot.clearRect(0, 0, W, H);
    into(shot, () => world(t, theme));
    for (let c = 0; c < W / CW; c++) for (let r = 0; r < H / CH; r++) {
      const k = clamp((t - FLIP - (9 - c + (5 - r)) / 14 * .75) / .32);
      if (k >= 1) continue;
      const x = c * CW, y = r * CH, w = Math.max(2, Math.round(CW * Math.cos(k * Math.PI / 2))), left = x + Math.round((CW - w) / 2);
      g.imageSmoothingEnabled = false;
      g.drawImage(shot.canvas, x, y, CW, CH, left, y, w, CH);
      if (k > 0) { rect(left, y, 1, CH, '#fff'); rect(left + w - 1, y, 1, CH, INK); rect(left, y, w, 1, '#ffd45c'); rect(left, y + CH - 1, w, 1, INK); }
    }
  },
};

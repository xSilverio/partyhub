// Çiftlik oyunu havasında özgün karakterler: iri baş, hacimli saç, parlayan gözler, katmanlı gölge ve sıcak koyu kontur.
// Her parça ayrı konturlanır; böylece saç, yüz, kol ve gövde birbirinden ayrılır. Ölçek 1:1 (yaklaşık 32×66 piksel).
import { dither, line, outlined, oval, poly, rect, round } from './kit';

type Tri = [string, string, string]; // orta, gölge, parlama

export interface Look {
  hair: 'long' | 'curly' | 'cap' | 'short' | 'bun' | 'elder';
  hairColor: Tri;
  skin?: Tri;
  eyes: string;
  shirt: Tri;
  outfit: 'cardigan' | 'hoodie' | 'jacket' | 'overalls' | 'apron' | 'vest';
  pants?: Tri;
  extra?: 'freckles' | 'glasses' | 'earrings' | 'scarf';
}

export type Mood = 'idle' | 'happy' | 'shock' | 'point';

const INK = '#3b1f2b';
const SKIN: Tri = ['#ffcb9c', '#dc8f68', '#ffe6c8'];
const PANTS: Tri = ['#41609f', '#2c3f73', '#6286c4'];

function legs(x: number, y: number, p: Tri, step: boolean) {
  outlined(() => {
    for (const side of [-1, 1]) {
      const lift = step && side > 0 ? 3 : 0;
      const l = side < 0 ? x - 9 : x + 1;
      rect(l, y - 19, 8, 15 - lift, p[0]);
      rect(side < 0 ? l + 6 : l, y - 19, 2, 15 - lift, p[1]);
      rect(l + (side < 0 ? 2 : 4), y - 16, 1, 9 - lift, p[2]);
      rect(l + 1, y - 10 - lift, 5, 1, p[1]);
      // bot: burun, bağcık, taban
      const b = l + (side < 0 ? -1 : 0);
      round(b, y - 6 - lift, 9, 6, 2, '#8a5232');
      rect(b + 1, y - 5 - lift, 5, 1, '#b9764a');
      rect(b + 3, y - 4 - lift, 3, 1, '#ffe2a8');
      rect(b, y - 2 - lift, 9, 2, '#4e2c1c');
    }
  }, INK);
}

function torso(x: number, y: number, who: Look, skin: Tri, p: Tri) {
  const [c, d, l] = who.shirt;
  outlined(() => {
    rect(x - 3, y - 37, 6, 5, skin[1]);
    poly([[x - 7, y - 34], [x + 7, y - 34], [x + 11, y - 29], [x + 9, y - 18], [x - 9, y - 18], [x - 11, y - 29]], c);
    poly([[x + 4, y - 33], [x + 11, y - 29], [x + 9, y - 18], [x + 4, y - 18]], d);
    rect(x - 8, y - 31, 2, 9, l);
    // kıyafet ayrıntısı
    if (who.outfit === 'cardigan') {
      poly([[x - 4, y - 34], [x + 4, y - 34], [x, y - 26]], '#fff1d8');
      line([x - 4, y - 34], [x, y - 26], l); line([x + 4, y - 34], [x, y - 26], d);
      for (const k of [25, 22]) rect(x, y - k, 2, 2, '#ffd45c');
      rect(x - 8, y - 23, 5, 1, d); rect(x + 3, y - 23, 5, 1, d);
    } else if (who.outfit === 'hoodie') {
      round(x - 7, y - 35, 14, 6, 3, d);
      round(x - 4, y - 35, 8, 3, 1, skin[1]);
      for (const k of [-3, 2]) { rect(x + k, y - 30, 1, 6, '#fff'); rect(x + k, y - 24, 1, 2, '#c8c8d8'); }
      poly([[x - 6, y - 23], [x + 6, y - 23], [x + 8, y - 19], [x - 8, y - 19]], d);
    } else if (who.outfit === 'jacket') {
      rect(x - 3, y - 34, 6, 16, '#fff1d8'); rect(x + 1, y - 34, 2, 16, '#d8c4a8');
      poly([[x - 7, y - 34], [x - 2, y - 34], [x - 3, y - 26]], l);
      poly([[x + 7, y - 34], [x + 2, y - 34], [x + 3, y - 26]], d);
      for (const k of [-8, 4]) { rect(x + k, y - 24, 4, 3, d); rect(x + k, y - 24, 4, 1, l); }
    } else if (who.outfit === 'overalls') {
      for (const k of [-6, 4]) { rect(x + k, y - 34, 3, 10, p[0]); rect(x + k + 2, y - 34, 1, 10, p[1]); rect(x + k, y - 27, 3, 2, '#ffd45c'); }
      rect(x - 7, y - 26, 14, 8, p[0]); rect(x + 4, y - 26, 3, 8, p[1]); rect(x - 7, y - 26, 14, 1, p[2]);
      rect(x - 3, y - 23, 6, 4, p[1]); rect(x - 2, y - 23, 4, 1, p[2]);
    } else if (who.outfit === 'apron') {
      rect(x - 3, y - 34, 6, 3, '#fff1d8');
      poly([[x - 5, y - 30], [x + 5, y - 30], [x + 7, y - 18], [x - 7, y - 18]], '#fff1d8');
      rect(x + 3, y - 29, 2, 11, '#d8c4a8');
      line([x - 5, y - 30], [x - 2, y - 34], '#fff1d8'); line([x + 4, y - 30], [x + 2, y - 34], '#fff1d8');
      oval(x, y - 24, 2, 2, '#ff6b81'); rect(x, y - 27, 1, 2, '#3b7a48');
    } else {
      poly([[x - 7, y - 34], [x - 2, y - 34], [x - 1, y - 18], [x - 9, y - 18]], '#6e8f5a');
      poly([[x + 7, y - 34], [x + 2, y - 34], [x + 1, y - 18], [x + 9, y - 18]], '#4f6c42');
      for (const k of [31, 27, 23]) rect(x, y - k, 1, 2, INK);
      rect(x - 7, y - 25, 4, 1, '#3c5232');
    }
    if (who.extra === 'scarf') {
      round(x - 8, y - 36, 16, 5, 2, '#ff6b81'); rect(x - 7, y - 34, 14, 1, '#c73a5c');
      rect(x + 3, y - 32, 4, 9, '#ff6b81'); rect(x + 5, y - 32, 2, 9, '#c73a5c');
      for (const k of [3, 5]) rect(x + k, y - 23, 1, 2, '#ff6b81');
    }
    // kemer ve toka
    rect(x - 9, y - 19, 18, 2, '#5a341f');
    rect(x - 2, y - 20, 4, 3, '#ffd45c'); rect(x - 1, y - 19, 2, 1, '#8a5232');
  }, INK);
}

/** Yanda sarkan kol: omuz, kol ağzı ve parmaklı el. */
function arm(x: number, y: number, side: number, who: Look, skin: Tri) {
  const [c, d, l] = who.shirt, a = side < 0 ? x - 14 : x + 9;
  outlined(() => {
    round(a, y - 33, 5, 14, 2, c);
    rect(side < 0 ? a + 3 : a, y - 31, 2, 11, d);
    rect(side < 0 ? a + 1 : a + 3, y - 30, 1, 7, l);
    rect(a, y - 21, 5, 2, d);
    round(a, y - 19, 5, 6, 2, skin[0]);
    rect(side < 0 ? a + 4 : a, y - 18, 1, 3, skin[1]);
    rect(a + 1, y - 15, 3, 1, skin[1]);
  }, INK);
}

/** Omuzdan seçilene uzanan kol; işaret parmağı önde. */
function pointing(x: number, y: number, side: number, who: Look, skin: Tri) {
  const [c, d] = who.shirt, sx = x + side * 9, hx = x + side * 19;
  outlined(() => {
    poly([[sx, y - 33], [hx, y - 39], [hx, y - 34], [sx, y - 26]], c);
    line([sx, y - 27], [hx, y - 35], d, 2);
    round(hx - 3, y - 41, 7, 6, 2, skin[0]);
    rect(side > 0 ? hx + 4 : hx - 7, y - 40, 4, 2, skin[0]);
    rect(hx - 1, y - 36, 4, 1, skin[1]);
  }, INK);
}

function hairBack(x: number, y: number, who: Look) {
  const [c, d, l] = who.hairColor;
  if (who.hair === 'long') outlined(() => {
    round(x - 15, y - 62, 30, 38, 9, d);
    for (const [k, len] of [[-13, 24], [-10, 30], [8, 29], [12, 23]] as const) rect(x + k, y - 54, 2, len, c);
    rect(x - 12, y - 42, 1, 12, l);
  }, INK);
  if (who.hair === 'curly') outlined(() => {
    for (const [k, j, r] of [[-12, 50, 6], [12, 50, 6], [-13, 41, 4], [13, 41, 4], [0, 58, 12]] as const) oval(x + k, y - j, r, r, d);
  }, INK);
}

function face(x: number, y: number, who: Look, skin: Tri, mood: Mood, look: number) {
  const [s, sd, sl] = skin;
  outlined(() => {
    for (const k of [-13, 10]) round(x + k, y - 49, 4, 7, 2, s);
    round(x - 11, y - 61, 22, 27, 9, s);
    // yanak ve çene gölgesi, alın parlaması
    rect(x + 8, y - 51, 3, 11, sd); rect(x - 7, y - 36, 14, 2, sd);
    rect(x - 8, y - 55, 2, 8, sl);
  }, INK);
  rect(x - 12, y - 47, 1, 3, sd); rect(x + 11, y - 47, 1, 3, sd);
  const gaze = look * 2;
  for (const side of [-1, 1]) {
    const ex = x + (side < 0 ? -7 : 3) + gaze;
    if (mood === 'happy') {
      rect(ex + 1, y - 48, 2, 1, INK); rect(ex, y - 47, 1, 2, INK); rect(ex + 3, y - 47, 1, 2, INK);
    } else {
      const h = mood === 'shock' ? 7 : 6, top = y - 49 - (mood === 'shock' ? 1 : 0);
      rect(ex, top - 1, 4, 1, INK);
      rect(ex, top, 4, h, '#fff');
      rect(ex + 1 + Math.sign(look), top + 1, 3 - Math.abs(Math.sign(look)), h - 2, who.eyes);
      rect(ex + 1 + Math.sign(look), top + 2, 2, h - 3, INK);
      rect(ex + 1, top + 1, 1, 2, '#fff');
      rect(ex, top + h, 4, 1, sd);
    }
    // kaşlar
    rect(ex - (side < 0 ? 1 : 0), y - (mood === 'shock' ? 56 : 53), 5, 1, who.hairColor[1]);
    rect(x + (side < 0 ? -10 : 6) + gaze, y - 42, 4, 2, '#f59a86');
  }
  rect(x - 1 + gaze, y - 43, 2, 2, sd); rect(x - 1 + gaze, y - 44, 1, 1, sl);
  if (mood === 'shock') { oval(x + gaze, y - 38, 2, 2, INK); rect(x - 1 + gaze, y - 37, 3, 1, '#e0607a'); }
  else if (mood === 'happy') { rect(x - 3 + gaze, y - 40, 6, 3, INK); rect(x - 2 + gaze, y - 40, 4, 1, '#fff'); rect(x - 1 + gaze, y - 38, 3, 1, '#e0607a'); }
  else { rect(x - 2 + gaze, y - 39, 4, 1, '#a8485a'); rect(x - 3 + gaze, y - 40, 1, 1, '#a8485a'); rect(x + 2 + gaze, y - 40, 1, 1, '#a8485a'); rect(x - 1 + gaze, y - 38, 2, 1, sd); }
  if (who.extra === 'freckles') for (const [k, j] of [[-9, 43], [-7, 41], [-5, 43], [4, 43], [6, 41], [8, 43]] as const) rect(x + k + gaze, y - j, 1, 1, '#b86848');
  if (who.extra === 'earrings') for (const k of [-12, 11]) { rect(x + k, y - 42, 1, 2, '#ffd45c'); rect(x + k - 1, y - 40, 3, 2, '#ffd45c'); rect(x + k, y - 40, 1, 1, '#fff'); }
  if (who.extra === 'glasses') {
    for (const k of [-9, 2]) {
      const gx = x + k + gaze;
      for (const j of [52, 42]) rect(gx + 1, y - j, 5, 1, '#5a648c');
      for (const i of [0, 6]) rect(gx + i, y - 51, 1, 9, '#5a648c');
      rect(gx + 1, y - 51, 1, 2, '#dff4ff');
    }
    rect(x - 2 + gaze, y - 48, 4, 1, '#5a648c');
  }
}

function hairFront(x: number, y: number, who: Look) {
  const [c, d, l] = who.hairColor;
  const strands = (points: [number, number, number][], color: string) => points.forEach(([k, j, n]) => line([x + k, y - j], [x + k - 2, y - j + n], color));
  outlined(() => {
    if (who.hair === 'long') {
      poly([[x - 12, y - 51], [x - 11, y - 61], [x - 5, y - 66], [x + 6, y - 66], [x + 11, y - 61], [x + 12, y - 50], [x + 7, y - 56], [x + 2, y - 54], [x - 2, y - 59], [x - 8, y - 53]], c);
      rect(x - 13, y - 55, 3, 17, c); rect(x + 10, y - 55, 3, 17, c); rect(x + 11, y - 54, 2, 16, d);
      strands([[-4, 64, 6], [2, 65, 9], [8, 62, 7]], d); strands([[-6, 63, 5], [0, 64, 5]], l);
      rect(x - 9, y - 63, 6, 2, l);
    } else if (who.hair === 'curly') {
      for (const [k, j, r] of [[-9, 58, 5], [-2, 62, 6], [6, 61, 5], [11, 55, 4], [-12, 52, 4], [2, 57, 4]] as const) {
        oval(x + k, y - j, r, r, d); oval(x + k, y - j - 1, r - 1, r - 1, c); rect(x + k - 2, y - j - 3, 3, 1, l); rect(x + k + 1, y - j + 1, 2, 1, d);
      }
    } else if (who.hair === 'short') {
      poly([[x - 12, y - 48], [x - 13, y - 58], [x - 7, y - 65], [x - 2, y - 63], [x + 3, y - 68], [x + 7, y - 64], [x + 13, y - 62], [x + 11, y - 58], [x + 12, y - 48], [x + 8, y - 55], [x + 4, y - 53], [x + 1, y - 57], [x - 4, y - 52], [x - 6, y - 56], [x - 10, y - 52]], c);
      rect(x + 9, y - 58, 3, 8, d);
      strands([[-3, 62, 7], [4, 65, 9], [9, 61, 6]], d); strands([[-7, 62, 6], [1, 63, 6]], l);
      rect(x - 8, y - 61, 5, 2, l);
    } else if (who.hair === 'bun') {
      oval(x, y - 68, 7, 6, c); rect(x - 4, y - 72, 5, 2, l); line([x - 5, y - 67], [x + 5, y - 70], d);
      rect(x - 8, y - 63, 16, 2, '#ffd45c');
      poly([[x - 12, y - 49], [x - 11, y - 59], [x - 6, y - 63], [x + 6, y - 63], [x + 11, y - 59], [x + 12, y - 49], [x + 9, y - 55], [x + 1, y - 58], [x - 9, y - 54]], c);
      rect(x - 12, y - 52, 2, 10, c); rect(x + 10, y - 52, 2, 10, d);
      strands([[-4, 61, 4], [6, 61, 5]], d); rect(x - 7, y - 60, 6, 1, l);
    } else if (who.hair === 'cap') {
      rect(x - 12, y - 55, 4, 9, c); rect(x + 8, y - 55, 4, 9, d);
      poly([[x - 12, y - 56], [x - 10, y - 63], [x - 5, y - 67], [x + 5, y - 67], [x + 10, y - 63], [x + 12, y - 56]], who.shirt[0]);
      poly([[x + 4, y - 67], [x + 10, y - 63], [x + 12, y - 56], [x + 6, y - 56]], who.shirt[1]);
      rect(x - 8, y - 63, 5, 2, who.shirt[2]);
      round(x - 14, y - 57, 28, 4, 2, who.shirt[1]); rect(x - 12, y - 57, 22, 1, who.shirt[2]);
      oval(x, y - 61, 3, 3, '#fff1d8'); rect(x - 1, y - 62, 2, 3, who.shirt[1]);
      strands([[-4, 53, 3], [1, 53, 4], [7, 53, 3]], c);
    } else {
      // saçsız tepe, yanlarda ak saç, gür sakal ve bıyık
      for (const k of [-13, 8]) { round(x + k, y - 55, 6, 13, 3, c); rect(x + k + 1, y - 53, 1, 8, l); rect(x + k + 4, y - 50, 1, 7, d); }
      poly([[x - 11, y - 44], [x - 6, y - 40], [x - 3, y - 41], [x + 3, y - 41], [x + 6, y - 40], [x + 11, y - 44], [x + 9, y - 33], [x + 3, y - 29], [x - 3, y - 29], [x - 9, y - 33]], c);
      strands([[-4, 37, 5], [2, 36, 6], [8, 38, 5]], d); strands([[-7, 38, 4], [-1, 36, 5]], l);
      round(x - 7, y - 42, 14, 4, 2, l); rect(x, y - 41, 1, 3, d);
      rect(x - 2, y - 37, 4, 1, '#a8485a');
      rect(x - 6, y - 59, 5, 1, '#fff1d8');
    }
  }, INK);
}

/**
 * Karakteri ayakları (x, y) noktasında olacak şekilde çizer.
 * `look`: bakış yönü (-1, 0, 1); `step`: yürüme karesi; `mood: point` kolunu `look` yönüne uzatır.
 */
export function person(x: number, y: number, who: Look, mood: Mood = 'idle', look = 0, step = false) {
  x = Math.round(x);
  y = Math.round(y);
  const skin = who.skin ?? SKIN, pants = who.pants ?? PANTS;
  const points = mood === 'point' && look !== 0;
  dither(x, y, 17, 3, '#1a1c4a');
  hairBack(x, y, who);
  legs(x, y, pants, step);
  torso(x, y, who, skin, pants);
  for (const side of [-1, 1]) if (!(points && side === look)) arm(x, y, side, who, skin);
  face(x, y, who, skin, mood, look);
  hairFront(x, y, who);
  if (points) pointing(x, y, look, who, skin);
  if (mood === 'shock') outlined(() => { poly([[x + 16, y - 62], [x + 19, y - 56], [x + 13, y - 56]], '#9be4fb'); oval(x + 16, y - 55, 3, 2, '#9be4fb'); rect(x + 14, y - 56, 1, 2, '#fff'); }, INK);
}

export const CAST: Look[] = [
  { hair: 'long', hairColor: ['#b0492c', '#76291f', '#ea8448'], eyes: '#3f8a4a', shirt: ['#5fae5a', '#3b7a48', '#8fd47c'], outfit: 'cardigan', extra: 'freckles' },
  { hair: 'curly', hairColor: ['#43304a', '#271a30', '#7a5480'], skin: ['#b87a52', '#8a5238', '#d89a6e'], eyes: '#6b3f2a', shirt: ['#f0a23c', '#bd6a28', '#ffc870'], outfit: 'hoodie', extra: 'earrings' },
  { hair: 'cap', hairColor: ['#7a4a2a', '#54301c', '#a86c3c'], eyes: '#3a5a9c', shirt: ['#d9485a', '#9c2c44', '#ff7a80'], outfit: 'jacket', pants: ['#4a4a62', '#32324a', '#6c6c8a'] },
  { hair: 'short', hairColor: ['#f0c05a', '#c4873a', '#ffe59a'], eyes: '#2f7ab8', shirt: ['#4a9ad8', '#2f66a8', '#84c4f0'], outfit: 'overalls', pants: ['#7a5a44', '#54392c', '#a07c60'] },
  { hair: 'bun', hairColor: ['#9450b4', '#602e7e', '#cc8ce0'], eyes: '#7a3a9c', shirt: ['#f08098', '#bc4c6c', '#ffb0c0'], outfit: 'apron', extra: 'glasses' },
  { hair: 'elder', hairColor: ['#d8d4e4', '#a49cb8', '#ffffff'], eyes: '#4a6a8a', shirt: ['#d8b888', '#a88a60', '#f0d8b0'], outfit: 'vest', pants: ['#4a4a5e', '#32323f', '#6a6a80'] },
];

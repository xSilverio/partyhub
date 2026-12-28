// Sahne karakterleri: her biri ayrı iskelette (boy, omuz, bel, kalça, baş, çene).
// İki kat ince bir tamponda boyanıp sahne pikseline indirilir; küçük ayrıntılar böyle korunur.
// Parçalar ışığa göre tonlanır (5 basamak, geçişler taramalı), üstteki parça alta gölge düşürür,
// kontur her malzemenin kendi koyu tonudur. Sonuç bir kez üretilip saklanır.
import { g } from './kit';

const W = 128, H = 176, CX = 64, FEET = 166;

export type Mood = 'idle' | 'happy' | 'shock' | 'point';
type Hair = 'long' | 'curly' | 'cap' | 'short' | 'bun' | 'elder';
type Outfit = 'cardigan' | 'hoodie' | 'jacket' | 'overalls' | 'apron' | 'vest';

export interface Look {
  hair: Hair;
  hairColor: string;
  skin: string;
  eyes: string;
  shirt: string;
  outfit: Outfit;
  accent: string;
  pants: string;
  shoes: string;
  extra?: 'freckles' | 'glasses' | 'earrings' | 'stubble' | 'cane';
  body: {
    leg: number; torso: number;
    /** yarım genişlikler */
    shoulder: number; waist: number; hip: number;
    head: [number, number];
    /** çene genişliği, baş genişliğine oranla */
    jaw: number;
    arm: number; thigh: number;
  };
}

// ---- boyama tamponu ----
const mats: string[] = [];
const matId = (hex: string) => { const i = mats.indexOf(hex); return i < 0 ? mats.push(hex) - 1 : i; };
const mat = new Int16Array(W * H), tone = new Int8Array(W * H), part = new Int16Array(W * H);
let parts = 0;
/** Gölge düşüren parçalar: kimlik → kaç piksel aşağıya. */
const casters = new Map<number, number>();

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Ton basamağı sayısı - 1; küçük ayrıntılar 0..4 ile verilir, iki katı alınır. */
const TOP = 8;
/** Işık sol üstten; 0 en koyu, TOP parlama. Basamaklar sık, tarama yalnızca geçişte. */
function shade(x: number, y: number, nx: number, ny: number) {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  const lit = -0.48 * nx - 0.56 * ny + 0.68 * nz;
  const level = 1.1 + lit * 5.4 + (BAYER[(y & 3) * 4 + (x & 3)]! / 16 - 0.5) * 0.5;
  return Math.max(0, Math.min(TOP, Math.floor(level + 0.5)));
}

type Normal = [number, number] | null;
/** Bir parçayı boyar: `at` piksel parçanın içindeyse yüzey yönünü döndürür. */
function paint(color: string, box: [number, number, number, number], at: (x: number, y: number) => Normal, caster = 0) {
  const id = ++parts, m = matId(color);
  if (caster) casters.set(id, caster);
  for (let y = Math.max(0, Math.floor(box[1])); y <= Math.min(H - 1, Math.ceil(box[3])); y++)
    for (let x = Math.max(0, Math.floor(box[0])); x <= Math.min(W - 1, Math.ceil(box[2])); x++) {
      const n = at(x + 0.5, y + 0.5);
      if (!n) continue;
      const i = y * W + x;
      mat[i] = m + 1; tone[i] = shade(x, y, n[0], n[1]); part[i] = id;
    }
  return id;
}

const oval = (cx: number, cy: number, rx: number, ry: number, c: string, keep?: (x: number, y: number) => boolean, caster = 0) =>
  paint(c, [cx - rx, cy - ry, cx + rx, cy + ry], (x, y) => {
    const u = (x - cx) / rx, v = (y - cy) / ry;
    return u * u + v * v <= 1 && (!keep || keep(x, y)) ? [u * 0.92, v * 0.92] : null;
  }, caster);

/** İki ucu yuvarlak, incelen uzuv. */
function limb(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number, c: string) {
  const dx = x2 - x1, dy = y2 - y1, len = dx * dx + dy * dy || 1, r = Math.max(r1, r2);
  return paint(c, [Math.min(x1, x2) - r, Math.min(y1, y2) - r, Math.max(x1, x2) + r, Math.max(y1, y2) + r], (x, y) => {
    const k = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len));
    const ex = x - (x1 + dx * k), ey = y - (y1 + dy * k), rad = r1 + (r2 - r1) * k;
    return ex * ex + ey * ey <= rad * rad ? [ex / rad * 0.92, ey / rad * 0.92] : null;
  });
}

/** Satır satır yarı genişliği verilen gövde: silindir gibi tonlanır. */
function column(cx: number, top: number, bottom: number, half: (k: number) => number, c: string) {
  return paint(c, [cx - 40, top, cx + 40, bottom], (x, y) => {
    if (y < top || y > bottom) return null;
    const k = (y - top) / (bottom - top), w = half(k), u = (x - cx) / w;
    return Math.abs(u) <= 1 ? [u * 0.9, k < 0.18 ? (k - 0.18) * 3 : 0.05] : null;
  });
}

/** Parçanın üstündeki bölgeyi başka malzemeye çevirir; tonlaması korunur. */
function decal(id: number, color: string, where: (x: number, y: number) => boolean, shift = 0) {
  const m = matId(color) + 1;
  for (let i = 0; i < W * H; i++)
    if (part[i] === id && where((i % W) + 0.5, Math.floor(i / W) + 0.5)) { mat[i] = m; tone[i] = Math.max(0, Math.min(TOP, tone[i]! + shift * 2)); }
}

/** Düz tonlu küçük ayrıntı; `id` verilmezse son parçaya eklenir. */
function dot(x: number, y: number, w: number, h: number, c: string, t = 2) {
  const m = matId(c) + 1;
  for (let j = Math.round(y); j < Math.round(y) + h; j++)
    for (let i = Math.round(x); i < Math.round(x) + w; i++)
      if (i >= 0 && i < W && j >= 0 && j < H) { const n = j * W + i; mat[n] = m; tone[n] = t * 2; if (!part[n]) part[n] = parts; }
}

/** Saç teli: yalnızca saç pikselinin tonunu kaydırır. */
function strand(hair: string, x1: number, y1: number, x2: number, y2: number, shift: number, bend = 0) {
  const m = matId(hair) + 1, n = Math.ceil(Math.hypot(x2 - x1, y2 - y1)) * 2 || 1;
  const seen = new Set<number>();
  for (let s = 0; s <= n; s++) {
    const k = s / n, x = Math.round(x1 + (x2 - x1) * k + Math.sin(k * Math.PI) * bend), y = Math.round(y1 + (y2 - y1) * k);
    const i = y * W + x;
    if (mat[i] === m && !seen.has(i)) { seen.add(i); tone[i] = Math.max(0, Math.min(TOP, tone[i]! + shift * 2)); }
  }
}

// ---- karakter ----
const mix = (a: string, b: string, k: number) => {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k)) as [number, number, number];
};
/** Gölgeler mora, parlamalar sıcak sarıya kayar; 0..TOP tonlar, sonuncusu kontur. */
const ramp = (c: string) => {
  const stops = [mix(c, '#3c1058', 0.5), mix(c, '#56185a', 0.25), mix(c, c, 0), mix(c, '#ffe6a8', 0.2), mix(c, '#fff4d0', 0.42)];
  const tones = Array.from({ length: TOP + 1 }, (_, t) => {
    const low = stops[Math.floor(t / 2)]!, high = stops[Math.ceil(t / 2)]!;
    return low.map((v, i) => Math.round((v + high[i]!) / 2));
  });
  return [...tones, mix(c, '#22061e', 0.68)];
};

function build(who: Look, mood: Mood, look: number, step: boolean): HTMLCanvasElement {
  mats.length = 0; mat.fill(0); tone.fill(0); part.fill(0); parts = 0; casters.clear();
  const { body: b, skin, hairColor: hair, shirt, accent, pants, shoes } = who;
  const stoop = who.extra === 'cane' ? 4 : 0;
  const hipY = FEET - b.leg, shoulderY = hipY - b.torso, [rx, ry] = b.head;
  const headY = shoulderY - ry + 3 + stoop, headX = CX + look;
  const points = mood === 'point' && look !== 0;

  // arkaya dökülen saç
  if (who.hair === 'long') {
    column(CX, headY - 6, shoulderY + 30, (k) => rx + 6 - 4 * k * k + Math.sin(k * 9) * 1.5, hair);
    for (let i = -3; i <= 3; i++) strand(hair, CX + i * 7, headY, CX + i * 6, shoulderY + 28, i % 2 ? -1 : 1, i);
  }
  if (who.hair === 'curly') for (const [x, y, r] of [[-19, -4, 11], [19, -4, 11], [-22, 9, 9], [22, 9, 9], [-17, 19, 8], [17, 19, 8], [0, -10, 22]] as const) oval(headX + x, headY + y, r, r, hair);

  // bacaklar ve ayakkabılar
  for (const s of [-1, 1]) {
    const lift = step && s > 0 ? 7 : 0;
    const top = CX + s * (b.hip - b.thigh - 0.5), foot = CX + s * (b.hip - b.thigh + (who.hair === 'cap' ? 3 : 0));
    const knee = hipY + b.leg * 0.48 - lift * 0.6;
    limb(top, hipY + 2, b.thigh, (top + foot) / 2, knee, b.thigh * 0.82, pants);
    const shin = limb((top + foot) / 2, knee, b.thigh * 0.82, foot, FEET - 8 - lift, b.thigh * 0.68, pants);
    decal(shin, pants, (_, y) => y > FEET - 12 - lift && y < FEET - 9 - lift, -1);
    oval(foot + s * 2, FEET - 4 - lift, b.thigh + 3, 6, shoes, (_, y) => y <= FEET - lift);
    dot(foot + s * 2 - b.thigh - 1, FEET - 1 - lift, b.thigh * 2 + 3, 2, shoes, 0);
    dot(foot - 2, FEET - 8 - lift, 5, 1, '#ffe2b0', 2);
  }

  // boyun ve gövde
  limb(CX, shoulderY + 4, 6, headX, shoulderY - 6 + stoop, 6, skin);
  const torso = column(CX, shoulderY, hipY + 5, (k) => {
    const w = k < 0.55 ? b.shoulder + (b.waist - b.shoulder) * (k / 0.55) : b.waist + (b.hip - b.waist) * ((k - 0.55) / 0.45);
    return k < 0.16 ? w * (0.55 + 0.45 * Math.sqrt(k / 0.16)) : w;
  }, shirt);
  const belt = hipY - 1, mid = shoulderY + b.torso * 0.5;
  const dx = (x: number) => Math.abs(x - CX);
  decal(torso, pants, (_, y) => y > belt);
  decal(torso, '#6a3a22', (_, y) => y > belt - 3 && y <= belt + 1);
  dot(CX - 4, belt - 3, 8, 5, '#ffcc3c', 3); dot(CX - 2, belt - 2, 4, 3, '#6a3a22', 1);
  if (who.outfit === 'cardigan') {
    decal(torso, '#fff0d8', (x, y) => dx(x) < (mid - y) * 0.55 && y < mid);
    decal(torso, shirt, (x, y) => dx(x) < 1.5 && y >= mid && y < belt - 3, -2);
    for (let y = mid + 3; y < belt - 6; y += 8) { dot(CX - 2, y, 4, 4, '#ffcc3c', 2); dot(CX - 2, y, 2, 2, '#ffcc3c', 4); }
    decal(torso, shirt, (x, y) => y > belt - 7 && y <= belt - 3, -1);
    for (const s of [-1, 1]) { dot(CX + s * 10 - 4, belt - 14, 9, 1, shirt, 0); dot(CX + s * 10 - 4, belt - 13, 9, 1, shirt, 3); }
  } else if (who.outfit === 'hoodie') {
    oval(CX, shoulderY + 4, b.shoulder * 0.66, 7, shirt, (x, y) => y > shoulderY + 1 || dx(x) > 7);
    oval(CX, shoulderY + 1, 7, 5, skin);
    for (const s of [-4, 3]) { dot(CX + s, shoulderY + 9, 1, 13, '#ffffff', 3); dot(CX + s - 1, shoulderY + 22, 3, 4, '#d8d0e8', 2); }
    decal(torso, shirt, (x, y) => y > mid + 4 && y < belt - 6 && dx(x) < 9 + (y - mid - 4) * 0.6, -1);
    decal(torso, shirt, (x, y) => y > belt - 8 && y <= belt - 3, -1);
    for (let x = CX - b.waist; x < CX + b.waist; x += 3) dot(x, belt - 7, 1, 4, shirt, 1);
  } else if (who.outfit === 'jacket') {
    decal(torso, '#f4ecdc', (x, y) => dx(x) < 7 + Math.max(0, shoulderY + 14 - y) * 0.6 && y < belt - 3);
    decal(torso, shirt, (x, y) => y < shoulderY + 16 && dx(x) >= 6 && dx(x) < 6 + (shoulderY + 16 - y) * 0.7, 1);
    for (const s of [-1, 1]) { dot(CX + s * 7 - (s < 0 ? 1 : 0), shoulderY + 12, 1, belt - shoulderY - 15, shirt, 0); dot(CX + s * 14 - 5, mid + 8, 11, 2, shirt, 0); }
    dot(CX - 1, shoulderY + 6, 2, 9, accent, 2);
  } else if (who.outfit === 'overalls') {
    decal(torso, pants, (x, y) => (y > mid - 2 && dx(x) < 12) || (y <= mid && dx(x) > 8 && dx(x) < 12) || y > belt - 8);
    for (const s of [-1, 1]) { dot(CX + s * 10 - 2, mid - 3, 5, 5, '#ffcc3c', 2); dot(CX + s * 10 - 2, mid - 3, 2, 2, '#ffcc3c', 4); }
    dot(CX - 7, mid + 4, 14, 1, pants, 0); dot(CX - 7, mid + 5, 1, 8, pants, 0); dot(CX + 6, mid + 5, 1, 8, pants, 0); dot(CX - 6, mid + 12, 12, 1, pants, 0);
  } else if (who.outfit === 'apron') {
    decal(torso, '#fff0d8', (x, y) => (y > mid - 8 && dx(x) < 11 + (y - mid) * 0.35) || (y <= mid - 8 && y > shoulderY + 3 && Math.abs(dx(x) - 8) < 1.6));
    column(CX, belt - 4, hipY + 16, (k) => b.hip * (0.82 + k * 0.16), '#fff0d8');
    for (let x = CX - b.hip + 4; x < CX + b.hip - 3; x += 5) dot(x, hipY + 13, 3, 2, accent, 3);
    oval(CX, mid + 4, 5, 5, accent); dot(CX - 1, mid - 3, 2, 4, '#3b7a48'); dot(CX + 1, mid - 3, 4, 2, '#58a858', 3);
  } else {
    decal(torso, accent, (x, y) => dx(x) > 3 + Math.max(0, mid - y) * 0.45 && y < belt - 3);
    decal(torso, accent, (x, y) => dx(x) <= 3 && y > mid && y < belt - 3, -1);
    for (let y = mid + 3; y < belt - 5; y += 7) dot(CX - 1, y, 3, 3, '#ffcc3c', 3);
    for (const s of [-1, 1]) dot(CX + s * 13 - 4, mid + 9, 9, 1, accent, 0);
    dot(CX - 4, shoulderY + 6, 8, 5, '#c2405a', 2); dot(CX - 1, shoulderY + 7, 3, 3, '#c2405a', 1);
  }

  // baş: kulaklar, kafatası, çene
  for (const s of [-1, 1]) { oval(headX + s * (rx - 1), headY + 5, 4, 6, skin); dot(headX + s * (rx - 1) - 1, headY + 4, 2, 4, skin, 1); }
  paint(skin, [headX - rx, headY - ry, headX + rx, headY + ry], (x, y) => {
    const v = (y - headY) / ry;
    if (v < -1 || v > 1) return null;
    const round = Math.sqrt(1 - v * v);
    const w = rx * (v < 0.1 ? round : round * (1 - b.jaw) + b.jaw * (1 - Math.max(0, v - 0.1) ** 3 * 0.55));
    const u = (x - headX) / w;
    return Math.abs(u) <= 1 ? [u * 0.62, v * 0.5 - 0.1] : null;
  }, 4);


  // yüz
  const gx = look * 3, eyeY = headY + 3;
  const lash = '#2a1020';
  for (const s of [-1, 1]) {
    const cheek = headX + gx + s * Math.round(rx * 0.58);
    for (let j = 0; j < 4; j++) for (let i = -4; i <= 4; i++) if ((i + j) % 2 === 0 && Math.abs(i) + Math.abs(j - 1.5) < 5) dot(cheek + i, eyeY + 7 + j, 1, 1, '#f4766a', 3);
  }
  dot(headX + gx - 1, eyeY + 6, 3, 2, skin, 1); dot(headX + gx - 1, eyeY + 5, 2, 1, skin, 4);
  const my = eyeY + 11, mx = headX + gx;
  if (who.extra === 'freckles') for (const [x, y] of [[-14, 8], [-11, 6], [-9, 9], [9, 9], [11, 6], [14, 8], [-6, 7], [6, 7]] as const) dot(mx + x, eyeY + y, 1, 1, skin, 0);
  if (who.extra === 'stubble') for (let y = my - 3; y < headY + ry - 1; y += 2) for (let x = mx - 13; x <= mx + 13; x += 2) if (mat[y * W + x] === matId(skin) + 1 && Math.abs(y - my - 1) > 2) dot(x + ((y >> 1) & 1), y, 1, 1, skin, 1);
  // ön saç
  const top = headY - ry;
  const cap = (line: (u: number) => number, grow = 3, up = 3) =>
    oval(headX, headY - up, rx + grow, ry + 1, hair, (x, y) => y < headY + line((x - headX) / rx), 4);
  if (who.hair === 'long') {
    cap((u) => (Math.abs(u) > 0.82 ? 14 : -ry * 0.62 + Math.max(0, u + 0.15) * 17 + Math.max(0, -u - 0.5) * 20));
    for (let i = 0; i < 9; i++) strand(hair, headX - 4, top - 1, headX - 22 + i * 6, headY - 2 + (i % 3) * 3, i % 2 ? -1 : 1, (i - 4) * 1.5);
    for (const s of [-1, 1]) limb(headX + s * (rx + 1), headY, 4, headX + s * (rx + 3), shoulderY + 16, 2, hair);
  } else if (who.hair === 'curly') {
    for (const [x, y, r] of [[-15, -14, 9], [-6, -20, 10], [6, -20, 10], [15, -14, 9], [-20, -3, 7], [20, -3, 7], [0, -17, 8]] as const) {
      oval(headX + x, headY + y, r, r, hair, undefined, 3);
      for (let a = 0; a < 20; a++) dot(headX + x + Math.round(Math.cos(a / 4) * a * r / 26), headY + y + Math.round(Math.sin(a / 4) * a * r / 26), 1, 1, hair, a % 8 < 4 ? 4 : 1);
    }
  } else if (who.hair === 'short') {
    cap((u) => (Math.abs(u) > 0.8 ? 4 : -ry * 0.55 + Math.abs(Math.sin(u * 7)) * 5));
    for (const [x, y, tx, ty] of [[-14, -18, -24, -24], [-4, -22, -8, -33], [7, -22, 12, -34], [16, -17, 27, -23]] as const) limb(headX + x, headY + y, 6, headX + tx, headY + ty, 0.8, hair);
    for (let i = 0; i < 10; i++) strand(hair, headX + 2, top, headX - 22 + i * 5, headY - 7, i % 2 ? -1 : 1, 2);
  } else if (who.hair === 'bun') {
    oval(headX, top - 8, 13, 11, hair);
    for (let i = -2; i <= 2; i++) strand(hair, headX - 11, top - 8 + i * 4, headX + 11, top - 12 + i * 4, i % 2 ? -1 : 1, 3);
    cap((u) => (Math.abs(u) > 0.76 ? 12 : -ry * 0.55 + u * u * 8));
    for (let i = -4; i <= 4; i++) strand(hair, headX, top - 2, headX + i * 6, headY - 6, i % 2 ? -1 : 1, i);
    limb(headX - 9, top + 1, 2.5, headX + 9, top + 1, 2.5, accent);
    for (const s of [-1, 1]) limb(headX + s * (rx - 1), headY - 4, 2.5, headX + s * (rx + 1), headY + 15, 1, hair);
  } else if (who.hair === 'cap') {
    for (const s of [-1, 1]) limb(headX + s * (rx - 1), headY - 8, 4, headX + s * (rx - 1), headY + 4, 2, hair);
    for (let i = -1; i <= 1; i++) limb(headX + i * 8 - 3, headY - ry * 0.52, 4, headX + i * 8 + 4, headY - ry * 0.34, 1, hair);
    const hat = oval(headX, headY - ry * 0.55, rx + 3, ry * 0.68, shirt, (_, y) => y < headY - ry * 0.52, 3);
    decal(hat, shirt, (x) => Math.abs(x - headX) > rx * 0.55 && Math.abs(x - headX) < rx * 0.55 + 1, -2);
    oval(headX + look * 5, headY - ry * 0.52, rx + 5, 4, shirt, undefined, 4);
    oval(headX, headY - ry * 0.9, 6, 6, '#fff0d8');
    for (let j = -3; j <= 3; j++) dot(headX - (3 - Math.abs(j)), headY - ry * 0.9 + j, 7 - Math.abs(j) * 2, 1, '#ffb42c', j < 0 ? 3 : 2);
  } else {
    for (const s of [-1, 1]) { limb(headX + s * (rx - 1), headY - 9, 5, headX + s * (rx + 1), headY + 6, 5, hair); strand(hair, headX + s * (rx - 2), headY - 12, headX + s * (rx + 2), headY + 8, -1, s * 2); }
    dot(headX - 9, top + 6, 8, 2, skin, 4);
    column(headX + gx, headY + 9, headY + ry + 15, (k) => Math.max(3, rx * (0.92 - k ** 2 * 0.78) + Math.sin(k * 14) * 1.4), hair);
    for (let i = -4; i <= 4; i++) strand(hair, mx + i * 4, my + 2, mx + i * 2, headY + ry + 14, i % 2 ? -1 : 1, i);
    for (const s of [-1, 1]) limb(mx, my - 2, 3.5, mx + s * 11, my + 2, 1, hair);
  }
  if (who.extra === 'earrings') for (const s of [-1, 1]) { oval(headX + s * (rx + 1), headY + 14, 4, 4, '#ffcc3c'); oval(headX + s * (rx + 1), headY + 14, 1.6, 1.6, skin); }

  // kollar: omuz, dirsek, bilek, el
  for (const s of [-1, 1]) {
    const sx = CX + s * (b.shoulder - 2), sy = shoulderY + 9;
    const sleeve = who.outfit === 'vest' ? '#f0dcb4' : shirt;
    const pointing = points && s === look;
    const cane = who.extra === 'cane' && s > 0 && !pointing;
    const [ex, ey] = pointing ? [sx + s * 13, sy + 3] : [sx + s * 5, sy + b.torso * 0.45];
    const [hx, hy] = pointing ? [sx + s * 25, sy - 8] : cane ? [sx + s * 9, hipY - 8] : [sx + s * 4, sy + b.torso * 0.9];
    if (cane) { limb(hx + 1, hy, 2, hx + 6, FEET - 2, 1.6, '#8a5230'); }
    limb(sx, sy, b.arm + 1, ex, ey, b.arm, sleeve);
    const fore = limb(ex, ey, b.arm, hx, hy, b.arm - 1, sleeve);
    decal(fore, who.outfit === 'overalls' || who.outfit === 'apron' ? skin : sleeve, (x, y) => Math.hypot(x - hx, y - hy) < (who.outfit === 'overalls' || who.outfit === 'apron' ? 11 : 6), who.outfit === 'overalls' || who.outfit === 'apron' ? 0 : -1);
    if (pointing) {
      oval(hx + s * 3, hy - 2, 5, 5, skin); limb(hx + s * 5, hy - 4, 2.2, hx + s * 13, hy - 7, 1.8, skin); limb(hx + s * 2, hy - 6, 2, hx + s * 4, hy - 9, 1.6, skin);
    } else {
      oval(hx, hy + 4, b.arm - 0.5, b.arm + 0.5, skin); limb(hx - s * 3, hy + 1, 1.8, hx - s * 4, hy + 7, 1.4, skin);
      for (const f of [-1, 2]) dot(hx + f, hy + 6, 1, 4, skin, 1);
    }
  }
  if (who.extra === 'cane') { const x = CX + b.shoulder + 7; limb(x, hipY - 8, 2.5, x + 5, hipY - 10, 2.5, '#8a5230'); }
  if (mood === 'shock') { const x = headX + rx + 8, y = top + 6; limb(x, y - 8, 0.8, x, y + 3, 4.5, '#8cdcf8'); dot(x - 2, y + 1, 2, 3, '#ffffff', 4); }

  // gölge düşürme: üstteki parçanın hemen altı bir ton koyulaşır
  for (let y = H - 1; y >= 0; y--) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!mat[i]) continue;
    for (let d = 1; d <= 4; d++) {
      const above = i - d * W;
      if (above < 0) break;
      if (part[above]! > part[i]! && d <= (casters.get(part[above]!) ?? 2)) { tone[i] = Math.max(0, tone[i]! - 2); break; }
    }
  }

  // 2×2 piksel bire iner: en sık görülen kazanır, eşitlikte koyu olan (göz ve ağız çizgileri kaybolmasın)
  const w = W / 2, h = H / 2;
  const small = new Int32Array(w * h).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const at = y * 2 * W + x * 2;
    const block = [at, at + 1, at + W, at + W + 1].filter((i) => mat[i]).map((i) => (mat[i]! - 1) * 16 + tone[i]!);
    if (block.length < 2) continue;
    const score = (v: number) => block.filter((o) => (o >> 4) === (v >> 4)).length * 16 - (v & 15);
    small[y * w + x] = block.reduce((best, v) => (score(v) > score(best) ? v : best));
  }

  // yüzün ince çizgileri küçültmede dağılmasın diye doğrudan sahne pikselinde çizilir
  const put = (x: number, y: number, n: number, k: number, color: string, t = 2) => {
    const m = matId(color) * 16 + t * 2;
    for (let j = y; j < y + k; j++) for (let i = x; i < x + n; i++) small[j * w + i] = m;
  };
  const ey = Math.round(eyeY / 2), fx = Math.round((headX + gx) / 2), side = Math.round(rx * 0.43 / 2);
  for (const s of [-1, 1]) {
    const x = fx + s * side;
    put(x - 2, ey - (mood === 'shock' ? 7 : 5), 5, 1, hair, 0);
    if (mood === 'happy') {
      put(x - 1, ey - 1, 3, 1, lash); put(x - 2, ey, 1, 1, lash); put(x + 2, ey, 1, 1, lash);
    } else {
      const top = ey - (mood === 'shock' ? 3 : 2), tall = mood === 'shock' ? 6 : 4;
      put(x - 2, top - 1, 5, 1, lash); put(x + s * 3, top, 1, 1, lash);
      put(x - 2, top, 5, tall, '#ffffff');
      const ix = x - 1 + Math.sign(look);
      put(ix, top, 3, tall, who.eyes); put(ix, top, 3, 1, who.eyes, 0);
      put(ix + 1, top + 1, 1, 2, lash); put(ix, top + 1, 1, 1, '#ffffff', 4);
    }
    if (who.extra === 'glasses') {
      const frame = '#566ab0';
      put(x - 2, ey - 4, 5, 1, frame); put(x - 2, ey + 3, 5, 1, frame);
      put(x - 4, ey - 2, 1, 4, frame); put(x + 4, ey - 2, 1, 4, frame);
      for (const [i, j] of [[-3, -3], [3, -3], [-3, 2], [3, 2]] as const) put(x + i, ey + j, 1, 1, frame);
    }
  }
  if (who.extra === 'glasses') put(fx - side + 4, ey - 2, side * 2 - 7, 1, '#566ab0');
  const lips = '#8c2c3c', ly = ey + 6;
  if (mood === 'shock') { put(fx - 1, ly - 1, 3, 4, '#4a1020'); put(fx - 1, ly + 2, 3, 1, '#e8687c'); }
  else if (mood === 'happy') { put(fx - 3, ly - 1, 7, 1, lash); put(fx - 2, ly, 5, 1, '#ffffff', 3); put(fx - 1, ly + 1, 3, 1, '#e8687c'); }
  else if (who.hair !== 'elder') { put(fx - 1, ly, 3, 1, lips); put(fx - 2, ly - 1, 1, 1, lips); put(fx + 2, ly - 1, 1, 1, lips); }

  const ramps = mats.map(ramp);
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = cv.getContext('2d')!, img = ctx.createImageData(w, h);
  const cell = (x: number, y: number) => (x >= 0 && x < w && y >= 0 && y < h ? small[y * w + x]! : -1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let rgb: number[] | undefined;
    const own = cell(x, y);
    if (own >= 0) rgb = ramps[own >> 4]![own & 15];
    else {
      const near = [cell(x - 1, y), cell(x + 1, y), cell(x, y - 1), cell(x, y + 1)].find((v) => v >= 0);
      if (near !== undefined) rgb = ramps[near >> 4]![TOP + 1];
      else {
        // ayak altı gölgesi
        const u = (x * 2 - CX) / (b.hip + 16), v = (y * 2 - FEET) / 6;
        if (u * u + v * v < 1 && (x + y) % 2 === 0) rgb = [26, 28, 74];
      }
    }
    if (rgb) img.data.set([rgb[0]!, rgb[1]!, rgb[2]!, 255], (y * w + x) * 4);
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

const made = new Map<string, HTMLCanvasElement>();

/**
 * Karakteri ayakları (x, y) noktasında olacak şekilde çizer.
 * `look`: bakış yönü (-1, 0, 1); `step`: yürüme karesi; `mood: point` kolunu `look` yönüne uzatır.
 */
export function person(x: number, y: number, who: Look, mood: Mood = 'idle', look = 0, step = false) {
  const key = `${CAST.indexOf(who)}|${mood}|${look}|${step}`;
  let sprite = made.get(key);
  if (!sprite) made.set(key, (sprite = build(who, mood, Math.sign(look), step)));
  g.drawImage(sprite, Math.round(x) - CX / 2, Math.round(y) - FEET / 2);
}

export const CAST: Look[] = [
  // uzun boylu, ince
  { hair: 'long', hairColor: '#d4582c', skin: '#ffc292', eyes: '#2f9a58', shirt: '#3f9a58', outfit: 'cardigan', accent: '#e8506a', pants: '#6c4a90', shoes: '#96522c', extra: 'freckles',
    body: { leg: 50, torso: 40, shoulder: 17, waist: 11, hip: 15, head: [20, 22], jaw: 0.5, arm: 5, thigh: 6.5 } },
  // orta boy, geniş kalçalı
  { hair: 'curly', hairColor: '#56305e', skin: '#b8744c', eyes: '#a86428', shirt: '#f09a2c', outfit: 'hoodie', accent: '#ffcc3c', pants: '#3c5cac', shoes: '#e8e0ec', extra: 'earrings',
    body: { leg: 41, torso: 38, shoulder: 19, waist: 15, hip: 21, head: [21, 21], jaw: 0.66, arm: 6, thigh: 8.5 } },
  // iri, geniş omuzlu
  { hair: 'cap', hairColor: '#84482a', skin: '#f2b284', eyes: '#3a68b0', shirt: '#cc3850', outfit: 'jacket', accent: '#cc3850', pants: '#4a4870', shoes: '#4c3a48', extra: 'stubble',
    body: { leg: 50, torso: 46, shoulder: 27, waist: 18, hip: 17, head: [20, 22], jaw: 0.84, arm: 7.5, thigh: 8 } },
  // kısa, çocuksu
  { hair: 'short', hairColor: '#f8b838', skin: '#ffc89c', eyes: '#2484c0', shirt: '#48a0d8', outfit: 'overalls', accent: '#e8506a', pants: '#8a5a40', shoes: '#c84038',
    body: { leg: 31, torso: 32, shoulder: 15, waist: 12, hip: 13, head: [23, 22], jaw: 0.56, arm: 4.8, thigh: 6 } },
  // ufak tefek, yuvarlak
  { hair: 'bun', hairColor: '#a44cbc', skin: '#ffc69c', eyes: '#8438a8', shirt: '#ec7496', outfit: 'apron', accent: '#f4586c', pants: '#465ca4', shoes: '#7a2c50', extra: 'glasses',
    body: { leg: 33, torso: 38, shoulder: 18, waist: 20, hip: 22, head: [21, 20], jaw: 0.72, arm: 6, thigh: 8.5 } },
  // tıknaz, hafif kambur, bastonlu
  { hair: 'elder', hairColor: '#d8d4e8', skin: '#eeb088', eyes: '#4a7490', shirt: '#dcb880', outfit: 'vest', accent: '#5e8a4a', pants: '#524e6c', shoes: '#5a3424', extra: 'cane',
    body: { leg: 36, torso: 44, shoulder: 23, waist: 23, hip: 19, head: [21, 21], jaw: 0.74, arm: 6.5, thigh: 7.5 } },
];

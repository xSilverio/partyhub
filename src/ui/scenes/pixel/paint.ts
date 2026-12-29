// Küçük bir boyama atölyesi: parçalar ışığa göre tonlanır (geçişler taramalı), üstteki parça alta gölge düşürür,
// kontur her malzemenin kendi koyu tonudur. İki kat ince boyanıp sahne pikseline indirilir.

const mats: string[] = [];
export const matId = (hex: string) => { const i = mats.indexOf(hex); return i < 0 ? mats.push(hex) - 1 : i; };
let W = 0, H = 0;
/** Düz tonlu boyama: tarama yok, üç ana ton (karakter portreleri). */
let flat = false;
/** Şekil ölçüsünün boyama pikseline oranı; küçülünce aynı şekil daha iri pikselle çizilir. */
let S = 1;
export let mat = new Int16Array(0);
let tone = new Int8Array(0), part = new Int16Array(0);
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
  if (flat) return lit > 0.9 ? 6 : lit > 0.42 ? 4 : lit > 0.02 ? 2 : 1;
  const level = 1.1 + lit * 5.4 + (BAYER[(y & 3) * 4 + (x & 3)]! / 16 - 0.5) * 0.5;
  return Math.max(0, Math.min(TOP, Math.floor(level + 0.5)));
}

type Normal = [number, number] | null;
/** Bir parçayı boyar: `at` piksel parçanın içindeyse yüzey yönünü döndürür. */
export function paint(color: string, box: [number, number, number, number], at: (x: number, y: number) => Normal, caster = 0) {
  const id = ++parts, m = matId(color);
  if (caster) casters.set(id, caster);
  for (let y = Math.max(0, Math.floor(box[1] * S)); y <= Math.min(H - 1, Math.ceil(box[3] * S)); y++)
    for (let x = Math.max(0, Math.floor(box[0] * S)); x <= Math.min(W - 1, Math.ceil(box[2] * S)); x++) {
      const n = at((x + 0.5) / S, (y + 0.5) / S);
      if (!n) continue;
      const i = y * W + x;
      mat[i] = m + 1; tone[i] = shade(x, y, n[0], n[1]); part[i] = id;
    }
  return id;
}

export const oval = (cx: number, cy: number, rx: number, ry: number, c: string, keep?: (x: number, y: number) => boolean, caster = 0) =>
  paint(c, [cx - rx, cy - ry, cx + rx, cy + ry], (x, y) => {
    const u = (x - cx) / rx, v = (y - cy) / ry;
    return u * u + v * v <= 1 && (!keep || keep(x, y)) ? [u * 0.92, v * 0.92] : null;
  }, caster);

/** İki ucu yuvarlak, incelen uzuv. */
export function limb(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number, c: string) {
  const dx = x2 - x1, dy = y2 - y1, len = dx * dx + dy * dy || 1, r = Math.max(r1, r2);
  return paint(c, [Math.min(x1, x2) - r, Math.min(y1, y2) - r, Math.max(x1, x2) + r, Math.max(y1, y2) + r], (x, y) => {
    const k = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len));
    const ex = x - (x1 + dx * k), ey = y - (y1 + dy * k), rad = r1 + (r2 - r1) * k;
    return ex * ex + ey * ey <= rad * rad ? [ex / rad * 0.92, ey / rad * 0.92] : null;
  });
}

/** Satır satır yarı genişliği verilen gövde: silindir gibi tonlanır. */
export function column(cx: number, top: number, bottom: number, half: (k: number) => number, c: string) {
  return paint(c, [cx - 40, top, cx + 40, bottom], (x, y) => {
    if (y < top || y > bottom) return null;
    const k = (y - top) / (bottom - top), w = half(k), u = (x - cx) / w;
    return Math.abs(u) <= 1 ? [u * 0.9, k < 0.18 ? (k - 0.18) * 3 : 0.05] : null;
  });
}

/** Parçanın üstündeki bölgeyi başka malzemeye çevirir; tonlaması korunur. */
export function decal(id: number, color: string, where: (x: number, y: number) => boolean, shift = 0) {
  const m = matId(color) + 1;
  for (let i = 0; i < W * H; i++)
    if (part[i] === id && where(((i % W) + 0.5) / S, (Math.floor(i / W) + 0.5) / S)) { mat[i] = m; tone[i] = Math.max(0, Math.min(TOP, tone[i]! + shift * 2)); }
}

/** Düz tonlu küçük ayrıntı; `id` verilmezse son parçaya eklenir. */
export function dot(x: number, y: number, w: number, h: number, c: string, t = 2) {
  const m = matId(c) + 1;
  for (let j = Math.round(y); j < Math.round(y) + h; j++)
    for (let i = Math.round(x); i < Math.round(x) + w; i++)
      if (i >= 0 && i < W && j >= 0 && j < H) { const n = j * W + i; mat[n] = m; tone[n] = t * 2; if (!part[n]) part[n] = parts; }
}

/** Saç teli: yalnızca saç pikselinin tonunu kaydırır. */
export function strand(hair: string, x1: number, y1: number, x2: number, y2: number, shift: number, bend = 0) {
  const m = matId(hair) + 1, n = Math.ceil(Math.hypot(x2 - x1, y2 - y1)) * 2 || 1;
  const seen = new Set<number>();
  for (let s = 0; s <= n; s++) {
    const k = s / n, x = Math.round(x1 + (x2 - x1) * k + Math.sin(k * Math.PI) * bend), y = Math.round(y1 + (y2 - y1) * k);
    const i = y * W + x;
    if (mat[i] === m && !seen.has(i)) { seen.add(i); tone[i] = Math.max(0, Math.min(TOP, tone[i]! + shift * 2)); }
  }
}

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


/** Yeni bir çizime başlar; ölçüler boyama pikselidir, sonuç bunun yarısı olur. */
export function begin(width: number, height: number, cel = false, scale = 1) {
  flat = cel;
  S = scale;
  if (width * height !== mat.length) { mat = new Int16Array(width * height); tone = new Int8Array(width * height); part = new Int16Array(width * height); }
  W = width; H = height;
  mats.length = 0; mat.fill(0); tone.fill(0); part.fill(0); parts = 0; casters.clear();
}

/** Sonuç pikseline doğrudan basan ince çizgi aracı. */
export type Put = (x: number, y: number, w: number, h: number, color: string, t?: number) => void;

/**
 * Gölgeleri düşürür, 2×2 pikseli bire indirir, ince ayrıntıları ekler ve konturlar.
 * `under`: boş kalan (konturun da olmadığı) piksele basılacak renk.
 */
export function finish(detail?: (put: Put) => void, under?: (x: number, y: number) => number[] | undefined): HTMLCanvasElement {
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

  detail?.((x, y, n, k, color, t = 2) => {
    const m = matId(color) * 16 + t * 2;
    for (let j = y; j < y + k; j++) for (let i = x; i < x + n; i++) if (i >= 0 && i < w && j >= 0 && j < h) small[j * w + i] = m;
  });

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
      else rgb = under?.(x, y);
    }
    if (rgb) img.data.set([rgb[0]!, rgb[1]!, rgb[2]!, 255], (y * w + x) * 4);
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

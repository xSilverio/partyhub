// Pixel art çizim araçları: 320×180 tuvale yalnızca tam piksel dikdörtgenler basılır.
export const W = 320;
export const H = 180;
export const INK = '#1a1c4a';
export type Pt = [number, number];
export type Ctx = CanvasRenderingContext2D;

export const layer = (): Ctx => Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d')!;

/** Çizimin yapıldığı katman; `into` ile geçici olarak değiştirilir. */
export let g: Ctx;
export function into(target: Ctx, draw: () => void) {
  const back = g;
  g = target;
  try { draw(); } finally { g = back; }
}

export const clamp = (x: number) => Math.min(Math.max(x, 0), 1);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, t: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
/** Sırasız ama her karede aynı kalan sayı dizisi: 0..1. */
export const hash = (i: number, salt = 0) => { const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x); };

export const rect = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

export function poly(p: Pt[], c: string) {
  const ys = p.map((v) => v[1]);
  const top = Math.max(-H, Math.floor(Math.min(...ys))), bottom = Math.min(Math.max(2 * H, g.canvas.height), Math.max(...ys));
  for (let y = top; y <= bottom; y++) {
    const xs: number[] = [];
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length]!, sy = y + .5;
      if ((a[1] <= sy) !== (b[1] <= sy)) xs.push(a[0] + (sy - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
    });
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) rect(xs[i]!, y, Math.round(xs[i + 1]!) - Math.round(xs[i]!), 1, c);
  }
}

export function line(a: Pt, b: Pt, c: string, size = 1) {
  const n = Math.min(600, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))) || 1);
  for (let i = 0; i <= n; i++) rect(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), size, size, c);
}

export function oval(cx: number, cy: number, rx: number, ry: number, c: string) {
  for (let y = -Math.round(ry); y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + .5)) ** 2)));
    rect(cx - w, cy + y, w * 2 + 1, 1, c);
  }
}
export const disc = (cx: number, cy: number, r: number, c: string) => oval(cx, cy, r, r, c);

/** Basamaklı yuvarlak köşeli dikdörtgen. */
export function round(x: number, y: number, w: number, h: number, r: number, c: string) {
  for (let i = 0; i < h; i++) {
    const d = Math.min(i, h - 1 - i);
    const cut = d < r ? Math.round(r - Math.sqrt(r * r - (r - d - .5) ** 2)) : 0;
    rect(x + cut, y + i, w - cut * 2, 1, c);
  }
}

/** Dört uçlu pixel ışıltısı. */
export function twinkle(x: number, y: number, r: number, c: string) {
  rect(x - r, y, r * 2 + 1, 1, c);
  rect(x, y - r, 1, r * 2 + 1, c);
  if (r > 2) rect(x - 1, y - 1, 3, 3, c);
}

/** Dama taramalı elips: yumuşak gölge ve ışık. */
export function dither(cx: number, cy: number, rx: number, ry: number, c: string, step = 2) {
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + .5)) ** 2)));
    for (let x = -half; x <= half; x++) if (!((x + y + 400) % step) && (step < 3 || !((y + 400) % 2))) rect(cx + x, cy + y, 1, 1, c);
  }
}

export const move = (p: Pt[], cx: number, cy: number, angle = 0, scale = 1): Pt[] =>
  p.map(([x, y]) => [cx + (x * Math.cos(angle) - y * Math.sin(angle)) * scale, cy + (x * Math.sin(angle) + y * Math.cos(angle)) * scale]);

let sprite: Ctx, sil: Ctx, big: Ctx;
const buffers = () => { sprite ??= layer(); sil ??= layer(); big ??= layer(); };

/** `source` katmanını 1 piksellik dış çizgiyle geçerli katmana basar. */
function stampOutline(source: Ctx, color: string) {
  sil.globalCompositeOperation = 'source-over';
  sil.clearRect(0, 0, W, H);
  sil.drawImage(source.canvas, 0, 0);
  sil.globalCompositeOperation = 'source-in';
  sil.fillStyle = color;
  sil.fillRect(0, 0, W, H);
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(sil.canvas, x!, y!);
  g.drawImage(source.canvas, 0, 0);
}

/** Bir çizimi dış çizgisiyle basar. */
export function outlined(draw: () => void, color = INK) {
  buffers();
  sprite.clearRect(0, 0, W, H);
  into(sprite, draw);
  stampOutline(sprite, color);
}

/**
 * (0,0) merkezli bir çizimi büyütüp döndürerek basar; kameraya fırlayan nesneler için.
 * Çizim ±150×±85 piksel içinde kalmalıdır.
 */
export function stamp(draw: () => void, x: number, y: number, scale = 1, angle = 0, color = INK) {
  buffers();
  // sprite katmanında (0,0) ortaya alınır; dış çizgi `big` üzerinde birleştirilir
  sprite.setTransform(1, 0, 0, 1, 0, 0);
  sprite.clearRect(0, 0, W, H);
  sprite.setTransform(1, 0, 0, 1, W / 2, H / 2);
  into(sprite, draw);
  sprite.setTransform(1, 0, 0, 1, 0, 0);
  big.clearRect(0, 0, W, H);
  into(big, () => stampOutline(sprite, color));
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(x, y);
  g.rotate(angle);
  g.scale(scale, scale);
  g.drawImage(big.canvas, -W / 2, -H / 2);
  g.restore();
}

/** Geçerli katmanda delik açar: altındaki oyun ekranı görünür. */
export function erase(draw: () => void) {
  g.save();
  g.globalCompositeOperation = 'destination-out';
  draw();
  g.restore();
}

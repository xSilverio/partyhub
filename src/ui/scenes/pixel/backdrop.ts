// Temaya göre hareketli pixel manzara: gökyüzü, uzak siluetler, yan dekorlar, zemin ve havada uçuşanlar.
import type { ThemeId } from '../../../types';
import { H, W, clamp, disc, g, hash, into, layer, lerp, line, oval, outlined, poly, rect, round, twinkle, type Ctx, type Pt } from './kit';
import type { TitleColors } from './title';

export interface Palette {
  sky: string[];
  moon: string;
  cloud: [string, string];
  far: [string, string, string];
  hill: string;
  tree: [string, string, string];
  ground: [string, string, string];
  accent: string[];
  particle: [string, string];
  title: TitleColors;
}

export const PALETTES: Record<ThemeId, Palette> = {
  christmas: {
    sky: ['#141a5c', '#1c2878', '#2b4aa8', '#4a5cbc', '#8a78d6', '#c592d0', '#ffb7c9'],
    moon: '#fff1c4', cloud: ['#f6d4ee', '#b99adf'], far: ['#6a74c4', '#5861b0', '#e6dcff'], hill: '#a9a8e8',
    tree: ['#2f7f8f', '#1f5a72', '#f4fbff'], ground: ['#f4f7ff', '#d3dcfb', '#b4bff0'],
    accent: ['#ff4d5e', '#ffc23d', '#3ee08a', '#4da6ff'], particle: ['#ffffff', '#dfe8ff'],
    title: { top: '#fff8e4', bottom: '#ffe27a', glow: '#ff6b9a' },
  },
  halloween: {
    sky: ['#120a2a', '#221040', '#3a1760', '#5c1f70', '#8c2f6c', '#c4485a', '#ff8c4a'],
    moon: '#ffd98a', cloud: ['#7a4a8c', '#54306a'], far: ['#3a1c52', '#2c1442', '#3a1c52'], hill: '#4a2260',
    tree: ['#1a0c24', '#12081a', '#2e1a3c'], ground: ['#4a2a4e', '#35203c', '#241530'],
    accent: ['#ff8a1e', '#ffc23d', '#9dff5c', '#c56bff'], particle: ['#ff9e2c', '#d9501e'],
    title: { top: '#ffe0a0', bottom: '#ff9e2c', glow: '#6b1fa0' },
  },
  neon: {
    sky: ['#07031a', '#0d0630', '#170a4a', '#2a0f66', '#4a127c', '#7c1888', '#c4218c'],
    moon: '#7ef9ff', cloud: ['#4a2a9c', '#2e1a70'], far: ['#1a0f44', '#120a34', '#ff2bd6'], hill: '#1b0b46',
    tree: ['#140c38', '#0c0724', '#2ef2ff'], ground: ['#14082e', '#ff2bd6', '#2ef2ff'],
    accent: ['#ff2bd6', '#2ef2ff', '#f9ff5c', '#7dff8a'], particle: ['#2ef2ff', '#ff7ae8'],
    title: { top: '#ffffff', bottom: '#2ef2ff', glow: '#ff2bd6' },
  },
  obsidian: {
    sky: ['#05060a', '#090b14', '#0e1220', '#151b30', '#212944', '#323a58', '#4a5270'],
    moon: '#e8ecf6', cloud: ['#4a5270', '#2e3450'], far: ['#1c2236', '#141928', '#8a93b8'], hill: '#1a2032',
    tree: ['#0c0f1a', '#06080f', '#5a648c'], ground: ['#232a40', '#181d2e', '#10131f'],
    accent: ['#cfd6ee', '#8fa0d8', '#e8d9a0', '#a0e0ff'], particle: ['#c8cee0', '#7a84a8'],
    title: { top: '#f4f6ff', bottom: '#c8cee4', glow: '#3a4470' },
  },
};

/** Rüzgâr: soldan sağa ilerleyen dalgalar ve ara ara sert esinti. */
export function wind(t: number, x: number) {
  const gust = Math.max(0, Math.sin(t * 1.1 - x * .012)) ** 4;
  return .25 + .3 * Math.sin(t * 2.3 - x * .03) + .12 * Math.sin(t * 6.1 - x * .09) + gust * .75;
}

const cache = new Map<string, Ctx>();
/** Hareketsiz katmanlar bir kez çizilir. */
function cached(key: string, draw: () => void) {
  let c = cache.get(key);
  if (!c) {
    c = layer();
    into(c, draw);
    cache.set(key, c);
  }
  g.drawImage(c.canvas, 0, 0);
}

function sky(theme: ThemeId, p: Palette) {
  cached(`sky-${theme}`, () => {
    const band = 19;
    p.sky.forEach((c, i) => {
      rect(0, i * band, W, i === p.sky.length - 1 ? H : band, c);
      if (i) for (let y = 0; y < 4; y++) for (let x = y % 2; x < W; x += y < 2 ? 2 : 4) rect(x, i * band - 1 - y, 1, 1, c);
    });
    // ay: hilal (yılbaşı, neon) ya da dolunay
    const full = theme === 'halloween' || theme === 'obsidian', r = full ? 16 : 13;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r + r && (full || (x - 7) ** 2 + (y + 5) ** 2 > 130)) rect(66 + x, 56 + y, 1, 1, p.moon);
    if (full) for (const [x, y, s] of [[-6, -4, 3], [5, 3, 4], [-2, 8, 2]]) disc(66 + x!, 56 + y!, s!, theme === 'halloween' ? '#f0b860' : '#c4cadd');
  });
}

function cloud(x: number, y: number, k: number, c: string, shade: string) {
  const puffs = [[-18, 2, 9], [-7, -4, 12], [8, -7, 15], [22, -1, 10]] as const;
  for (const [px, py, r] of puffs) disc(x + Math.round(px * k), y + Math.round(py * k) + 3, Math.round(r * k), shade);
  for (const [px, py, r] of puffs) disc(x + Math.round(px * k) - 1, y + Math.round(py * k), Math.round(r * k) - 1, c);
  round(x - Math.round(28 * k), y + Math.round(3 * k), Math.round(60 * k), Math.round(10 * k), 4, shade);
}

/** Tepesi en çok, dibi hiç eğilmeyen çam. */
function pine(x: number, base: number, h: number, [body, dark, snow]: [string, string, string], lean: number) {
  const bend = (pts: Pt[]) => pts.map(([px, py]) => [px + lean * clamp((base - py) / h) ** 1.6, py] as Pt);
  rect(x - 1, base - 4, 3, 5, '#5a3a68');
  for (let i = 2; i >= 0; i--) {
    const top = base - h + i * h * .22, bottom = base - h * .46 + i * h * .2, half = h * (.19 + i * .075);
    const flap = Math.round(lean * .25) * (i % 2);
    poly(bend([[x, top], [x + half + flap, bottom], [x - half + flap, bottom]]), body);
    poly(bend([[x + 1, top + 2], [x + half + flap, bottom], [x + half * .35, bottom]]), dark);
    poly(bend([[x, top], [x + half * .42, top + h * .14], [x, top + h * .1], [x - half * .42, top + h * .15]]), snow);
  }
}

function deadTree(x: number, base: number, h: number, c: string, lean: number) {
  const at = (dx: number, up: number): Pt => [x + dx + lean * (up / h) ** 1.6, base - up];
  poly([at(-h * .07, 0), at(h * .08, 0), at(h * .02, h * .7), at(-h * .02, h * .7)], c);
  const twig = (a: Pt, b: Pt, w: number) => line(a, b, c, w);
  twig(at(0, h * .4), at(-h * .3, h * .68), 3); twig(at(-h * .18, h * .57), at(-h * .2, h * .82), 2);
  twig(at(0, h * .55), at(h * .28, h * .78), 3); twig(at(h * .16, h * .68), at(h * .36, h * .66), 1);
  twig(at(0, h * .68), at(-h * .06, h), 2); twig(at(-h * .03, h * .86), at(h * .14, h * .98), 1);
}

function tower(x: number, base: number, h: number, p: Palette, t: number, seed: number) {
  const w = Math.round(h * .34);
  rect(x - w / 2, base - h, w, h, p.tree[0]);
  rect(x + w / 2 - 4, base - h, 4, h, p.tree[1]);
  rect(x - w / 2, base - h, w, 1, p.tree[2]);
  rect(x, base - h - 7, 1, 7, p.tree[2]);
  if (Math.sin(t * 4 + seed) > 0) rect(x - 1, base - h - 9, 3, 2, p.accent[0]!);
  for (let y = base - h + 5, row = 0; y < base - 4; y += 7, row++)
    for (let i = 0; i < Math.floor((w - 5) / 5); i++) {
      const k = hash(row * 9 + i, seed + Math.floor(t * .7 + hash(row, i)));
      if (k > .45) rect(x - w / 2 + 3 + i * 5, y, 2, 3, p.accent[Math.floor(k * 97) % p.accent.length]!);
    }
}

function crystal(x: number, base: number, h: number, p: Palette, t: number) {
  const half = h * .2, top: Pt = [x + h * .06, base - h];
  poly([[x - half, base], [x - half * .7, base - h * .72], top, [x + half, base - h * .66], [x + half * .8, base]], p.tree[0]);
  poly([top, [x + half, base - h * .66], [x + half * .8, base], [x + half * .15, base]], p.tree[1]);
  line([x - half * .7, base - h * .72], top, p.tree[2]);
  const shine = (t * .6 + x * .01) % 1.6;
  if (shine < 1) line([x - half * .6, base - h * .7 * shine], [x - half * .2, base - h * .7 * shine - 8], p.accent[1]!);
}

const SIDES: [number, number, number][] = [[18, 143, 82], [52, 135, 56], [80, 130, 38], [245, 131, 40], [276, 136, 60], [308, 145, 86]];
const FAR: [number, number][] = Array.from({ length: 17 }, (_, i) => [-4 + i * 20 + Math.round(hash(i) * 8), 20 + Math.round(hash(i, 2) * 14)]);

function farLayer(theme: ThemeId, p: Palette, t: number) {
  for (const [x, h] of FAR) {
    if (theme === 'christmas') pine(x, 124, h, p.far, Math.round(wind(t, x) * h * .1));
    else if (theme === 'halloween') deadTree(x, 124, h + 4, p.far[0], wind(t, x) * h * .1);
    else if (theme === 'neon') {
      rect(x - 8, 124 - h - 6, 17, h + 8, p.far[0]);
      for (let y = 124 - h - 2; y < 120; y += 6) rect(x - 4 + Math.round(hash(y, x) * 6), y, 2, 2, hash(y, x + Math.floor(t)) > .6 ? p.far[2] : p.far[1]);
    } else crystal(x, 124, h + 6, { ...p, tree: [p.far[0], p.far[1], p.far[2]] }, t);
  }
}

function sideLayer(theme: ThemeId, p: Palette, t: number) {
  SIDES.forEach(([x, base, h], i) => {
    if (theme === 'christmas') pine(x, base, h, p.tree, wind(t, x) * h * .11);
    else if (theme === 'halloween') deadTree(x, base, h + 6, p.tree[0], wind(t, x) * h * .09);
    else if (theme === 'neon') tower(x, base, h + 10, p, t, i);
    else crystal(x, base, h, p, t);
  });
}

/** Cadılar Bayramı kabakları, yılbaşı hediyeleri, neon tabelaları, obsidyen mumları. */
function props(theme: ThemeId, p: Palette, t: number) {
  const flicker = (i: number) => Math.sin(t * 9 + i * 2.1) + Math.sin(t * 17 + i);
  if (theme === 'christmas') {
    for (const [x, y, w, h, c, r] of [[20, 150, 30, 26, '#ff6b81', '#ffe27a'], [55, 163, 20, 17, '#4fd0a5', '#fff4cf'], [272, 155, 28, 24, '#4fd0a5', '#ff6b81']] as const)
      outlined(() => {
        round(x, y, w, h, 4, c);
        rect(x + w - 6, y + 3, 4, h - 5, '#0003');
        rect(x + w / 2 - 2, y, 5, h, r);
        round(x - 2, y - 3, w + 4, 7, 2, c);
        for (const d of [-1, 1]) poly([[x + w / 2, y - 3], [x + w / 2 + d * 10, y - 11], [x + w / 2 + d * 12, y - 4]], r);
      });
  } else if (theme === 'halloween') {
    for (const [i, [x, y, r]] of ([[34, 164, 15], [62, 171, 9], [284, 166, 13]] as const).entries())
      outlined(() => {
        oval(x, y, r + 4, r, '#e8721a');
        oval(x, y, Math.round(r * .5), r, '#ff9a30');
        rect(x - 1, y - r - 4, 3, 5, '#3f7a3a');
        const glow = flicker(i) > 0 ? '#fff2a0' : '#ffd04a';
        poly([[x - 9, y - 2], [x - 5, y - 8], [x - 2, y - 2]], glow);
        poly([[x + 2, y - 2], [x + 5, y - 8], [x + 9, y - 2]], glow);
        poly([[x - 10, y + 3], [x - 4, y + 5], [x, y + 3], [x + 4, y + 5], [x + 10, y + 3], [x + 5, y + 9], [x - 5, y + 9]], glow);
      });
  } else {
    for (const [i, x] of [26, 46, 276, 298].entries()) {
      const h = 16 + (i % 2) * 8, y = 172;
      const c = p.accent[i % p.accent.length]!;
      if (theme === 'neon') {
        const on = flicker(i) > -1.4;
        outlined(() => { rect(x - 1, y - h, 3, h, '#3a2a6a'); round(x - 8, y - h - 12, 17, 13, 3, on ? c : '#3a2a6a'); rect(x - 4, y - h - 8, 9, 2, '#fff'); });
      } else {
        outlined(() => { rect(x - 3, y - h, 7, h, '#c8cee0'); rect(x + 2, y - h, 2, h, '#8a93b0'); });
        poly([[x - 2, y - h - 2], [x + flicker(i), y - h - 10], [x + 3, y - h - 2]], '#ffd04a');
      }
    }
  }
}

/** Sağ üstten ve sol üstten sarkan süs dizileri. */
export function garland(theme: ThemeId, p: Palette, t: number) {
  for (const [x0, x1] of [[-12, 70], [250, 332]] as const) {
    const at = (k: number): Pt => [lerp(x0, x1, k) + Math.sin(k * Math.PI) * wind(t, x0) * 5, 4 + Math.sin(k * Math.PI) * (24 + Math.sin(t * 3 + x0) * 2.5)];
    for (let i = 0; i < 16; i++) line(at(i / 16), at((i + 1) / 16), theme === 'halloween' || theme === 'obsidian' ? '#05040c' : '#1a1c4a');
    for (let i = 1; i < 8; i++) {
      const [x, y] = at(i / 8).map(Math.round) as Pt, c = p.accent[i % p.accent.length]!;
      if ((i + Math.floor(t * 3)) % 2) twinkle(x, y + 4, 4, c);
      if (theme === 'halloween' && i % 2) {
        const flap = Math.floor(t * 8 + i) % 2 ? -3 : 1;
        poly([[x, y + 4], [x - 8, y + 4 + flap], [x - 4, y + 7], [x, y + 8], [x + 4, y + 7], [x + 8, y + 4 + flap]], '#0c0616');
      } else outlined(() => { rect(x - 1, y + 1, 3, 2, '#465087'); round(x - 2, y + 2, 5, 7, 2, c); rect(x - 1, y + 4, 1, 2, '#fff'); });
    }
  }
}

function ground(theme: ThemeId, p: Palette) {
  cached(`ground-${theme}`, () => {
    const hill: Pt[] = [[0, 133], [50, 126], [120, 128], [180, 132], [250, 128], [320, 130], [320, 180], [0, 180]];
    poly(hill, p.ground[0]);
    if (theme === 'neon') {
      // parlayan ızgara
      line([0, 130], [320, 130], p.ground[1]);
      for (const y of [134, 140, 148, 159, 173]) line([0, y], [320, y], p.ground[1]);
      for (let i = -7; i <= 7; i++) line([160 + i * 16, 130], [160 + i * 62, 179], p.ground[2]);
      return;
    }
    hill.slice(0, 5).forEach((a, i) => line([a[0], a[1] - 1], [hill[i + 1]![0], hill[i + 1]![1] - 1], '#1a1c4a'));
    poly([[0, 162], [60, 152], [130, 160], [200, 154], [270, 148], [320, 160], [320, 180], [0, 180]], p.ground[1]);
    poly([[0, 174], [90, 166], [180, 176], [320, 170], [320, 180], [0, 180]], p.ground[2]);
    for (let i = 0; i < 30; i++) twinkle(Math.round(hash(i, 5) * W), 136 + Math.round(hash(i, 6) * 40), i % 4 ? 0 : 1, p.ground[2]);
  });
}

/** Sahnenin arkasında kalan her şey. */
export function backdrop(theme: ThemeId, t: number) {
  const p = PALETTES[theme];
  sky(theme, p);
  for (let i = 0; i < 60; i++) {
    const k = Math.sin(t * 2 + hash(i, 3) * 6);
    if (k > -.4) twinkle(Math.round(hash(i) * W), 2 + Math.round(hash(i, 1) * 83), k > .5 && i % 8 === 0 ? 2 : 0, '#fff');
  }
  const meteor = (t + 2.6) % 4.5;
  if (meteor < .6) {
    const mx = 95 + meteor * 190, my = 12 + meteor * 55;
    line([mx - 22, my - 6], [mx, my], p.cloud[1]);
    line([mx - 9, my - 3], [mx, my], '#fff');
  }
  const drift = (x: number, v: number) => Math.round((x + v * t + 60) % 440) - 60;
  cloud(drift(30, 7), 108, 1.1, ...p.cloud);
  cloud(drift(286, 7), 98, 1.3, ...p.cloud);
  cloud(drift(160, 11), 117, .8, ...p.cloud);
  farLayer(theme, p, t);
  cached(`hill-${theme}`, () => poly([[0, 119], [55, 110], [130, 120], [215, 111], [320, 114], [320, 180], [0, 180]], p.hill));
  outlined(() => sideLayer(theme, p, t), theme === 'neon' ? p.tree[1] : '#1a1c4a');
  ground(theme, p);
}

/** Sahnenin önünde: dekorlar, süsler ve uçuşan parçacıklar. */
export function foreground(theme: ThemeId, t: number, hang = true) {
  const p = PALETTES[theme];
  props(theme, p, t);
  if (hang) garland(theme, p, t);
  if (theme === 'christmas') outlined(() => {
    for (const [x, y, r] of [[2, 190, 20], [30, 192, 17], [70, 196, 19], [248, 196, 18], [292, 193, 18], [322, 188, 20]] as const) disc(x, y, r, '#fff');
  });
  // uçuşanlar: kar, yaprak, neon kıvılcımı, kül
  for (let i = 0; i < 70; i++) {
    const v = 8 + (i % 3) * 8, x = (hash(i) * W + v * 1.4 * t + Math.sin(t * 2 + i) * 4 + wind(t, hash(i) * W) * 6) % W;
    const fall = (hash(i, 4) * H + v * t) % H, y = theme === 'neon' || theme === 'obsidian' ? H - fall : fall;
    const size = i % 7 ? 1 : 2;
    rect(x, y, theme === 'halloween' ? size + (Math.floor(t * 6 + i) % 2) : size, size, p.particle[i % 2]!);
  }
  // rüzgâr şeritleri
  for (let i = 0; i < 4; i++) {
    const k = ((t + i * .83) % 2.6) / 1.5;
    if (k > 1) continue;
    const y0 = [62, 100, 126, 80][i]!, x0 = [-30, 40, -60, 150][i]!;
    for (let u = Math.max(0, k * 1.4 - .4); u < Math.min(1, k * 1.4); u += .008) {
      const curl = clamp((u - .72) / .28) * Math.PI * 1.7;
      rect(x0 + Math.min(u, .72) * 190 + Math.sin(curl) * 7, y0 + Math.sin(u * 8) * 3 - (1 - Math.cos(curl)) * 7, 1, 1, p.cloud[0]);
    }
  }
}

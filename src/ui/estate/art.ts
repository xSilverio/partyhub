// Mahalle Kimin? tahtasının çizimi. Bir çizim pikseli TV ölçüsünde 2 pikseldir; her kare tek ızgarada durur.
import { MAX_LEVEL, STREETS, TILES, type EstateView } from '../../estate';
import type { ThemeId } from '../../types';
import { COLORS } from '../scenes/pixel/icons';
import { INK, disc, dither, hash, into, line, oval, poly, rect, round, twinkle, type Ctx, type Pt } from '../scenes/pixel/kit';

export const COLS = 10;
export const ROWS = 6;
/** Karenin altındaki isim şeridi. */
export const PLATE = 17;

export interface Cell { x: number; y: number; w: number; h: number }
/** Başlangıç sağ altta; taşlar saat yönünde döner. */
const spot = (i: number): Pt => (i <= 9 ? [9 - i, 5] : i <= 14 ? [0, 14 - i] : i <= 23 ? [i - 14, 0] : [9, i - 23]);
export function cellsFor(width: number, height: number): Cell[] {
  const X = (c: number) => Math.round((c * width) / COLS), Y = (r: number) => Math.round((r * height) / ROWS);
  return TILES.map((_, i) => {
    const [c, r] = spot(i);
    return { x: X(c), y: Y(r), w: X(c + 1) - X(c), h: Y(r + 1) - Y(r) };
  });
}

/** Temaya göre zemin: iki tonlu arsa, kaldırım, çatı üstü (kar gibi) ve pencere ışığı. */
const LAND: Record<ThemeId, { lot: string; speck: string; walk: string; walkEdge: string; cap?: string; glass: string }> = {
  neon: { lot: '#2c1d66', speck: '#4a2f96', walk: '#5a4a9c', walkEdge: '#3a2c74', glass: '#7ef9ff' },
  christmas: { lot: '#e6eefc', speck: '#c4d2f4', walk: '#b4bfe4', walkEdge: '#8c98c8', cap: '#ffffff', glass: '#ffe28a' },
  halloween: { lot: '#4c2f58', speck: '#6a3f6c', walk: '#7a5a6c', walkEdge: '#54384c', glass: '#ffae3c' },
  obsidian: { lot: '#262d42', speck: '#39425f', walk: '#59637f', walkEdge: '#3a425c', glass: '#ffe9a8' },
};

const art = (s: string) => s.trim().split(/\s+/);
/** Dükkânların çatısındaki tabelalar; harfler icons.ts renkleridir. */
const SIGNS: Record<string, string[]> = {
  'Simitçi': art('...kkkkk... ..knnonnk.. .knokkkonk. .knk...knk. .kok...kok. .knk...knk. .knokkkonk. ..knnonnk.. ...kkkkk...'),
  'Bakkal': art('.....kk... ....kek... .kkkkkkk.. krrrrrrrk. krwrrrrdk. krwrrrrdk. krrrrrrdk. .krrrrdk.. ..kkkkk...'),
  'Kuaför': art('..kkk.. .kyyyk. .kkkkk. .krwbk. .kwbrk. .kbrwk. .krwbk. .kkkkk. .kyyyk.'),
  'Çay Bahçesi': art('.kkkkkkk. .kwwwwwk. .krrrrrk. ..krrrk.. ..krork.. .krrorrk. .krrrrrk. ..kkkkk.. kwwwwwwwk .kkkkkkk.'),
  'Pideci': art('..kkkkkkkk.. .knoooooonk. knoyryyeyonk knoryyeryonk knoyyryyyonk .knoooooonk. ..kkkkkkkk..'),
  'Dondurmacı': art('..kkkk.. .kppppk. kpwpppsk ksswsssk .kkkkkk. .knnonk. ..knnk.. ..knok.. ...kk...'),
  'Oyun Salonu': art('...kkk... ..krrrk.. ..krwrk.. ...kkk... ...kgk... kkkkkkkkk kbbbbbyek kbbbbbbbk kkkkkkkkk'),
  'Sinema': art('.kk..kk... kggkkggk.. kggkkggk.k .kkkkkk.kk kbbbbbbkwk kbwwbbbkwk kbbbbbbkwk kkkkkkkk.k'),
  'Bowling': art('..kkk...... .kwwwk..... .krrrk..... .kwwwk.kkk. kwwwwkkpppk kwwwwkpwppk kwwwwkppppk .kkkk.kkkk.'),
  'Karaoke': art('...kkkk ..kggwgk ..kgwggk ..kggggk ...kkkk. ...kpk.. ..kpk... ..kpk... ...k....'),
  'Dans Pisti': art('....k.... ..kkkkk.. .kcwpcwk. kcpbcwpbk kwbcwpbck kpcwbcpwk .kbwpcbk. ..kkkkk..'),
  'Konser Alanı': art('...kkkkkkk ...kcccccck ...kkkkkkk ...kk...kk ...kk...kk .kkkk.kkkk kccckkccck kccckkccck .kkk..kkk.'),
  'Otel': art('kk......... kwkkk...... kwwwkkkkkk. kwwwkrrrrrk kkkkkrrrrrk knnnnnnnnnk kkkkkkkkkkk'),
  'Yat Limanı': art('.....k..... ....kwkk... ...kwwkrk.. ..kwwwkrrk. .kwwwwkrrrk kkkkkkkkkkk kbbbbbbbbbk .kwwwwwwwk. ..kkkkkkk..'),
};
const WALLS: Record<string, string> = {
  'Simitçi': '#f4d8a4', 'Bakkal': '#8fd0a0', 'Kuaför': '#f0b4c8', 'Çay Bahçesi': '#a8d86c', 'Pideci': '#e8b070', 'Dondurmacı': '#ffd0e0',
  'Oyun Salonu': '#7c8cf0', 'Sinema': '#c8505c', 'Bowling': '#74c8d8', 'Karaoke': '#a070d8', 'Dans Pisti': '#e070b8', 'Konser Alanı': '#6c78c8',
  'Otel': '#f0e0b8', 'Yat Limanı': '#80c4e8', 'Gökdelen': '#8ca8d0',
};

const shade = (c: string, k: number) =>
  '#' + [1, 3, 5].map((i) => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('');

function pixels(rows: string[], cx: number, bottom: number) {
  const x = Math.round(cx - Math.max(...rows.map((r) => r.length)) / 2), y = bottom - rows.length;
  rows.forEach((row, j) => [...row].forEach((k, i) => COLORS[k] && rect(x + i, y + j, 1, 1, COLORS[k]!)));
}

/** Dükkân: (cx, floor) kapının önü. Kat çıktıkça yükselir, çatısına yıldız dizilir. */
export function building(name: string, cx: number, floor: number, level: number, street: number, theme: ThemeId, owned = true) {
  const land = LAND[theme], wall = owned ? WALLS[name]! : shade(WALLS[name]!, -0.3), dark = shade(wall, -0.24), light = shade(wall, 0.35), band = STREETS[street]!.color;
  const tower = name === 'Gökdelen', w = tower ? 26 : 40, h = (tower ? 18 : 14) + level * 3, x = cx - w / 2, top = floor - h;
  const lit = (i: number) => (owned && hash(i, street + level) > 0.25 ? land.glass : shade(land.glass, -0.55));
  rect(x - 1, top - 1, w + 2, h + 1, INK);
  rect(x, top, w, h, wall);
  rect(x, top, 1, h, light);
  rect(x + w - 4, top, 4, h, dark);
  // tuğla izleri
  for (let i = 0; i < 9; i++) rect(x + 2 + Math.floor(hash(i, 4) * (w - 9)), top + 3 + Math.floor(hash(i, 5) * (h - 6)), 3, 1, dark);
  // saçak
  rect(x - 3, top - 3, w + 6, 4, INK);
  rect(x - 2, top - 2, w + 4, 2, land.cap ?? shade(band, -0.1));
  if (land.cap) for (let i = 0; i < 5; i++) rect(x + i * 9, top, 3, 1 + (i % 2), land.cap);
  // üst kat pencereleri
  for (let r = 0; r < level + (tower ? 1 : 0); r++) for (let i = 0; i < (tower ? 4 : 6); i++) rect(x + 3 + i * (tower ? 5 : 6), top + 2 + r * 3, 3, 2, lit(r * 7 + i));
  // vitrin, kapı ve çizgili tente
  rect(x + 3, floor - 9, 7, 9, INK); rect(x + 4, floor - 8, 5, 8, shade(band, -0.45)); rect(x + 8, floor - 4, 1, 1, '#ffd23d');
  rect(x + 12, floor - 8, w - 17, 6, INK); rect(x + 13, floor - 7, w - 19, 4, land.glass); rect(x + 14, floor - 7, 3, 1, '#ffffff');
  for (let i = 0; i < w + 2; i++) rect(x - 1 + i, floor - 13, 1, i % 6 === 0 ? 4 : 5, Math.floor(i / 4) % 2 ? '#fff4e4' : band);
  rect(x - 1, floor - 14, w + 2, 1, INK);
  if (tower) {
    rect(cx - 1, top - 8, 2, 5, INK); rect(cx - 6, top - 5, 12, 2, INK); rect(cx - 5, top - 5, 10, 1, wall);
  } else pixels(SIGNS[name]!, cx, top - 1);
  for (let i = 0; i < level; i++) {
    const sx = x + w + 4, sy = floor - 4 - i * 6;
    rect(sx - 2, sy - 2, 5, 5, INK); twinkle(sx, sy, 1, '#ffd23d');
  }
}

const tree = (x: number, y: number, leaf: string, cap?: string) => {
  rect(x - 1, y - 5, 3, 5, '#7a4a2c');
  disc(x, y - 10, 6, INK); disc(x, y - 10, 5, leaf); disc(x - 1, y - 11, 3, shade(leaf, 0.25));
  if (cap) oval(x, y - 14, 3, 1, cap);
};

/** Ceza kartları: mavi D ve kırmızı C, yelpaze gibi. */
function dareCards(cx: number, floor: number) {
  const card = (x: number, tilt: number, color: string, letter: string[]) => {
    const at = (px: number, py: number): Pt => [x + px * Math.cos(tilt) - py * Math.sin(tilt), floor - 16 + px * Math.sin(tilt) + py * Math.cos(tilt)];
    const box = (m: number): Pt[] => [at(-9 + m, -14 + m), at(9 - m, -14 + m), at(9 - m, 14 - m), at(-9 + m, 14 - m)];
    poly(box(-1), INK); poly(box(0), '#ffffff'); poly(box(2), color);
    letter.forEach((row, j) => [...row].forEach((k, i) => k === '1' && rect(...at(-5 + i * 2, -7 + j * 2), 2, 2, '#ffffff')));
  };
  card(cx - 9, -0.22, '#3a7ce8', ['11110', '10001', '10001', '10001', '10001', '10001', '11110']);
  card(cx + 9, 0.2, '#e8384c', ['01111', '10000', '10000', '10000', '10000', '10000', '01111']);
}

function luckBox(cx: number, floor: number) {
  round(cx - 13, floor - 27, 27, 27, 3, INK);
  round(cx - 12, floor - 26, 25, 25, 2, '#f4b42c');
  rect(cx - 11, floor - 26, 23, 2, '#ffe08a'); rect(cx - 12, floor - 4, 25, 3, '#c07a1c');
  for (const [x, y] of [[-10, -23], [9, -23], [-10, -7], [9, -7]] as const) rect(cx + x, floor + y, 2, 2, '#8a5210');
  ['01110', '10001', '00001', '00110', '00100', '00000', '00100'].forEach((row, j) => [...row].forEach((k, i) => {
    if (k === '1') { rect(cx - 4 + i * 2, floor - 20 + j * 2, 2, 2, '#8a5210'); rect(cx - 5 + i * 2, floor - 21 + j * 2, 2, 2, '#ffffff'); }
  }));
}

function corner(kind: string, c: Cell, floor: number, theme: ThemeId) {
  const cx = c.x + Math.round(c.w / 2), land = LAND[theme];
  if (kind === 'start') {
    for (let j = 0; j < 3; j++) for (let i = 0; i < c.w / 4; i++) rect(c.x + i * 4, floor - 6 + j * 3, 4, 3, (i + j) % 2 ? '#ffffff' : INK);
    // yürüyüş yönünü gösteren ok
    const a: Pt[] = [[-20, -20], [-6, -33], [-6, -26], [14, -26], [14, -14], [-6, -14], [-6, -7]];
    poly(a.map(([x, y]): Pt => [cx + x - 1, floor + y - 1]), INK); poly(a.map(([x, y]): Pt => [cx + x + 1, floor + y + 1]), INK);
    poly(a.map(([x, y]): Pt => [cx + x, floor + y]), '#3ee08a');
    line([cx - 5, floor - 25], [cx + 13, floor - 25], '#b8ffd8');
  } else if (kind === 'jail') {
    rect(cx - 23, floor - 31, 46, 31, INK); rect(cx - 22, floor - 30, 44, 30, '#8a93b8'); rect(cx + 17, floor - 30, 5, 30, '#6a7298');
    for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) rect(cx - 21 + x * 7 + (y % 2) * 3, floor - 25 + y * 6, 5, 1, '#6a7298');
    for (let i = 0; i < 6; i++) rect(cx - 23 + i * 8, floor - 34, 5, 4, INK), rect(cx - 22 + i * 8, floor - 33, 3, 3, '#a4acd0');
    rect(cx - 15, floor - 22, 30, 16, INK); rect(cx - 14, floor - 21, 28, 14, '#2a2c50');
    for (let i = 0; i < 6; i++) rect(cx - 12 + i * 5, floor - 21, 2, 14, '#dfe5ff');
  } else if (kind === 'park') {
    const leaf = { neon: '#2f9e8a', christmas: '#3a8a6c', halloween: '#c8642c', obsidian: '#46607c' }[theme];
    tree(c.x + 11, floor - 6, leaf, land.cap); tree(c.x + c.w - 11, floor - 8, leaf, land.cap);
    oval(cx, floor - 5, 15, 5, INK); oval(cx, floor - 6, 14, 4, '#c8d4ff'); oval(cx, floor - 6, 11, 3, '#4da6ff');
    rect(cx - 2, floor - 17, 4, 11, '#c8d4ff'); oval(cx, floor - 17, 6, 2, '#c8d4ff');
  }
}

/** Polis arabası; tepe lambaları dönüşümlü yanar. */
function police(cx: number, floor: number, t: number) {
  const on = Math.floor(t * 4) % 2 === 0;
  round(cx - 23, floor - 15, 46, 12, 3, INK); round(cx - 22, floor - 14, 44, 10, 2, '#f4f6ff'); rect(cx - 22, floor - 9, 44, 3, '#2f5cc8');
  round(cx - 13, floor - 23, 26, 10, 3, INK); round(cx - 12, floor - 22, 24, 8, 2, '#f4f6ff'); rect(cx - 10, floor - 20, 9, 6, '#4a5a8c'); rect(cx + 1, floor - 20, 9, 6, '#4a5a8c');
  for (const s of [-13, 13]) { disc(cx + s, floor - 3, 4, INK); disc(cx + s, floor - 3, 1, '#c8d4ff'); }
  rect(cx - 7, floor - 27, 14, 4, INK); rect(cx - 6, floor - 26, 6, 3, on ? '#ff4d5e' : '#7a1c2c'); rect(cx, floor - 26, 6, 3, on ? '#1c3a7a' : '#4da6ff');
  dither(cx + (on ? -8 : 8), floor - 28, 12, 6, on ? '#ff4d5e' : '#4da6ff', 3);
}

const cx = (c: Cell) => c.x + Math.round(c.w / 2);
export const floorOf = (c: Cell) => c.y + c.h - PLATE - 1;

/** Yer, bina ve isim şeritleri; yalnızca tapular değişince yeniden çizilir. */
export function drawBoard(out: Ctx, cells: Cell[], theme: ThemeId, lots: EstateView['lots'], colorOf: (id: string) => string | undefined) {
  const land = LAND[theme];
  out.clearRect(0, 0, out.canvas.width, out.canvas.height);
  into(out, () => cells.forEach((c, i) => {
    const tile = TILES[i]!, floor = floorOf(c), lot = lots[i], owner = lot && colorOf(lot.owner);
    rect(c.x, c.y, c.w, c.h, INK);
    rect(c.x + 1, c.y + 1, c.w - 2, c.h - 2, tile.kind === 'penalty' ? '#5c1c3c' : tile.kind === 'luck' ? '#1c5c4a' : land.lot);
    for (let k = 0; k < 22; k++) rect(c.x + 3 + hash(k, i) * (c.w - 8), c.y + 3 + hash(k, i + 40) * (c.h - PLATE - 8), k % 3 ? 1 : 2, 1, tile.kind === 'penalty' ? '#8c2c50' : tile.kind === 'luck' ? '#2c8a6a' : land.speck);
    // kaldırım taşları
    rect(c.x + 1, floor - 5, c.w - 2, 7, land.walk);
    for (let x = 6 + (i % 2) * 4; x < c.w - 2; x += 9) rect(c.x + x, floor - 5, 1, 7, land.walkEdge);
    rect(c.x + 1, floor - 5, c.w - 2, 1, land.walkEdge);
    // isim şeridi: sokağın rengi, sahibi varsa altında onun rengi
    const plate = tile.street !== undefined ? STREETS[tile.street]!.color : tile.kind === 'penalty' ? '#c82c48' : tile.kind === 'luck' ? '#1f9a70' : '#3a4478';
    rect(c.x + 1, c.y + c.h - PLATE, c.w - 2, PLATE - 1, shade(plate, -0.45));
    rect(c.x + 1, c.y + c.h - PLATE, c.w - 2, 1, INK);
    rect(c.x + 1, c.y + c.h - PLATE + 1, c.w - 2, 2, plate);
    if (owner) { rect(c.x + 1, c.y + c.h - 8, c.w - 2, 7, INK); rect(c.x + 1, c.y + c.h - 7, c.w - 2, 6, shade(owner, -0.35)); }
    const x = cx(c);
    if (tile.kind === 'lot') {
      building(tile.name, x, floor - 3, lot?.level ?? 0, tile.street!, theme, !!lot);
      if (owner) { rect(c.x + 5, floor - 25, 1, 23, INK); rect(c.x + 6, floor - 25, 8, 6, INK); rect(c.x + 6, floor - 24, 7, 4, owner); }
    } else if (tile.kind === 'penalty') dareCards(x, floor - 2);
    else if (tile.kind === 'luck') luckBox(x, floor - 3);
    else if (tile.kind === 'tax') {
      const f = floor - 3;
      poly([[x - 22, f - 20], [x, f - 32], [x + 22, f - 20]], INK); poly([[x - 18, f - 21], [x, f - 30], [x + 18, f - 21]], '#e8e4f4');
      rect(x - 20, f - 20, 40, 20, INK); rect(x - 19, f - 19, 38, 18, '#c8c4dc');
      for (let k = 0; k < 5; k++) { rect(x - 17 + k * 8, f - 18, 4, 16, '#f8f4ff'); rect(x - 14 + k * 8, f - 18, 1, 16, '#9a94b8'); }
      disc(x, f - 24, 3, '#ffd23d');
    } else corner(tile.kind, c, floor - 2, theme);
  }));
}

/** Her karede yeniden çizilen küçük hareketler. */
export function drawLife(cells: Cell[], t: number, view: EstateView) {
  cells.forEach((c, i) => {
    const tile = TILES[i]!, floor = floorOf(c), x = cx(c), beat = Math.floor(t * 5);
    if (tile.kind === 'police') police(x, floor - 2, t);
    if (tile.kind === 'penalty') {
      // kartların üstünde kıvılcım
      const k = (beat + i * 3) % 14;
      if (k < 3) twinkle(x - 16 + ((beat + i) * 7) % 33, floor - 32 + (beat * 5 + i) % 18, k === 1 ? 2 : 1, '#ffd23d');
    }
    if (tile.kind === 'luck') {
      const k = (beat + i) % 9;
      if (k < 5) rect(x - 11 + k * 5, floor - 28, 2, 24, '#ffe9a8');
    }
    if (tile.kind === 'park') {
      for (let k = 0; k < 6; k++) { const u = (t * 1.3 + k / 6) % 1, s = k % 2 ? 1 : -1; rect(x + s * u * 10, floor - 21 - Math.sin(u * Math.PI) * 6 + u * 12, 1, 2, '#c8f0ff'); }
      // biriken para havuzun önünde yığılır
      const coins = Math.min(14, Math.ceil(view.pot / 50));
      for (let k = 0; k < coins; k++) { const px = x - 15 + (k % 7) * 5, py = floor - 1 - Math.floor(k / 7) * 3; rect(px - 1, py - 1, 6, 4, INK); rect(px, py, 4, 2, k % 2 ? '#ffd23d' : '#ffe98a'); }
    }
    if (tile.name === 'Gökdelen' && beat % 6 < 3) rect(x - 1, floor - 3 - 18 - (view.lots[i]?.level ?? 0) * 3 - 10, 2, 2, '#ff4d5e');
    if (tile.name === 'Pideci') for (let k = 0; k < 3; k++) { const u = (t * 0.5 + k / 3) % 1; disc(x + 15 + Math.sin(u * 5) * 2, floor - 24 - u * 14, u < 0.5 ? 1 : 2, u < 0.5 ? '#f4f0ff' : '#b8b0cc'); }
  });
}

/** Zar; `spin` 0 iken düz durur. (x, y) ortası. */
export function die(x: number, y: number, face: number, spin: number, size = 1) {
  const r = 11 * size;
  const at = (px: number, py: number): Pt => [x + (px * Math.cos(spin) - py * Math.sin(spin)) * r, y + (px * Math.sin(spin) + py * Math.cos(spin)) * r];
  const box = (k: number): Pt[] => [at(-k, -k), at(k, -k), at(k, k), at(-k, k)];
  const low = box(1.1).map(([a, b]): Pt => [a, b + 3 * size]);
  poly(low, INK); poly(box(1.1), INK); poly(box(1), '#fdf6ff');
  poly([at(-1, 0.7), at(1, 0.7), at(1, 1), at(-1, 1)], '#cbbfe4');
  const P: Record<number, Pt[]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  for (const [a, b] of P[face]!) { const [px, py] = at(a * 0.52, b * 0.52); disc(px, py, Math.max(1, Math.round((face === 1 ? 3 : 2) * size)), face === 1 ? '#e8384c' : INK); }
}

/** Taşın altındaki renkli halka ve sırası gelenin oku. */
export function ring(x: number, y: number, color: string) {
  oval(x, y, 9, 3, INK); oval(x, y, 8, 2, color);
}
export function arrow(x: number, y: number, color: string) {
  poly([[x - 6, y - 6], [x + 6, y - 6], [x, y + 2]], INK); poly([[x - 4, y - 5], [x + 4, y - 5], [x, y]], color);
}

/** Merkezdeki pencere için tek bina. */
export function shopfront(out: Ctx, tile: number, level: number, theme: ThemeId) {
  out.clearRect(0, 0, out.canvas.width, out.canvas.height);
  into(out, () => building(TILES[tile]!.name, out.canvas.width / 2, out.canvas.height - 1, Math.min(level, MAX_LEVEL), TILES[tile]!.street!, theme));
}

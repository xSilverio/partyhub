// 5×7 pixel harfler (Türkçe işaretlerle) ve sahne başlığı.
import { W, outlined, rect } from './kit';

const FONT: Record<string, string> = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01111 11000 10000 10000 10000 11000 01111', D: '11110 10001 10001 10001 10001 10001 11110',
  E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01111 11000 10000 10111 10001 11001 01111', H: '10001 10001 10001 11111 10001 10001 10001',
  I: '11111 00100 00100 00100 00100 00100 11111', K: '10001 10010 10100 11000 10100 10010 10001',
  L: '10000 10000 10000 10000 10000 10000 11111', M: '10001 11011 10101 10101 10001 10001 10001',
  N: '10001 11001 11001 10101 10011 10011 10001', O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 01010 01010 00100',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  '1': '00100 01100 00100 00100 00100 00100 01110', '?': '01110 10001 00001 00110 00100 00000 00100',
  '.': '00000 00000 00000 00000 00000 00000 00100', '!': '00100 00100 00100 00100 00100 00000 00100',
};
/** İşaretli harfler: taban harf + üstte (-) ya da altta (+) ek satırlar. */
const MARKS: Record<string, [string, [number, string][]]> = {
  'Ç': ['C', [[7, '00100'], [8, '01000']]],
  'Ş': ['S', [[7, '00100'], [8, '01000']]],
  'Ğ': ['G', [[-3, '10001'], [-2, '01110']]],
  'İ': ['I', [[-2, '00100']]],
  'Ö': ['O', [[-2, '01010']]],
  'Ü': ['U', [[-2, '01010']]],
};

/** Yazıdaki bütün harfler çizilebiliyor mu; eksik harf ekranda boşluk olarak kalır. */
export const hasGlyphs = (text: string) => [...text].every((c) => c === ' ' || (MARKS[c]?.[0] ?? c) in FONT);

export interface TitleColors { top: string; bottom: string; glow: string }

type Cell = [number, number, number];
function cellsFor(text: string, y: number, size: number): Cell[] {
  const width = [...text].reduce((n, c) => n + (c === ' ' ? 4 : 6), -1);
  let x = Math.round((W - width * size) / 2);
  const cells: Cell[] = [];
  for (const ch of text) {
    if (ch === ' ') { x += 4 * size; continue; }
    const [base, marks] = MARKS[ch] ?? [ch, []];
    const rows: [number, string][] = [...(FONT[base] ?? '').split(' ').map((r, i) => [i, r] as [number, string]), ...marks];
    for (const [r, bits] of rows) [...bits].forEach((v, c) => v === '1' && cells.push([x + c * size, y + r * size, r]));
    x += 6 * size;
  }
  return cells;
}

/** `cx` merkezli tek satır düz pixel yazı. */
export function textAt(line: string, cx: number, y: number, size: number, color: string) {
  for (const [x, cy] of cellsFor(line, y, size)) rect(x - W / 2 + cx, cy, size, size, color);
}

/** Ortalanmış, en fazla iki satırlık başlık. */
export function title(lines: string[], y: number, colors: TitleColors) {
  const widest = Math.max(...lines.map((l) => [...l].reduce((n, c) => n + (c === ' ' ? 4 : 6), -1)));
  const size = Math.max(2, Math.min(4, Math.floor(300 / widest)));
  const cells = lines.flatMap((l, i) => cellsFor(l, y + i * size * 11, size));
  outlined(() => cells.forEach(([x, cy]) => rect(x - 1, cy - 1, size + 2, size + 3, colors.glow)));
  cells.forEach(([x, cy, r]) => rect(x, cy, size, size, r < 4 ? colors.top : colors.bottom));
}

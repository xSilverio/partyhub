// Yılbaşı gökyüzünden geçen kızak: üç geyik, Noel Baba, hediye çuvalı ve arkada yıldız tozu. Sağa bakar.
import { hash, into, line, outlined, poly, rect, round, twinkle, type Ctx, type Pt } from './kit';

export const SANTA_W = 142;
export const SANTA_H = 50;

const INKS: Record<string, string> = {
  a: '#e8c48a', b: '#b0703c', l: '#e0b080', d: '#5a3424', k: '#1a1c4a', r: '#ff3b4e', y: '#ffd45c',
  w: '#ffffff', g: '#d3dcfb', s: '#ffc9a0', c: '#e0303f', m: '#a81e34',
};
function sprite(rows: string[], x: number, y: number) {
  rows.forEach((row, j) => [...row].forEach((k, i) => INKS[k] && rect(x + i, y + j, 1, 1, INKS[k]!)));
}

const DEER = [
  '...........a..a..',
  '.........a.a.a...',
  '..........aa.a.a.',
  '...........a..a..',
  '...........bbbb..',
  '..........lbbkbb.',
  '...........bbbbbn',
  '.w........bbbll..',
  '.wbbbrybbbbbb....',
  '..bbbrbbbbbbb....',
  '..bbbrbbbbbb.....',
  '..bblrlllbbb.....',
];
/** Dörtnala: bacaklar açılır, toplanır. */
const LEGS = [
  ['.bb.......bbb....', 'bb..........bb...', 'd.............d..'],
  ['..bb......bb.....', '..b........bb....', '..d.........d....'],
  ['...bb....bb......', '....bb..bb.......', '.....d..d........'],
  ['..bb......bb.....', '..b........bb....', '..d.........d....'],
];
/** Yüz, sakal ve ponponlu külah. */
const HEAD = [
  '...ccccc....',
  '..cccccccc..',
  '.ccccccccc..',
  '.wwwwwwwwww.',
  '..wssskssk..',
  '..wssssssss.',
  '..wwwwrwww..',
  '..wwwwwwww..',
  '...wwwwwg...',
  '....wwwg....',
];

export function santa(target: Ctx, t: number) {
  target.clearRect(0, 0, SANTA_W, SANTA_H);
  const sway = (i: number) => Math.round(Math.sin(t * 3.4 - i * .9) * 2);
  const deer = [76, 98, 120].map((x, i) => ({ x, y: 17 + sway(i + 1) }));
  const y = 14 + sway(0);
  into(target, () => {
    // yıldız tozu
    for (let i = 0; i < 16; i++) {
      const age = (t * .9 + hash(i)) % 1, x = 30 - age * 30;
      twinkle(Math.round(x), Math.round(y + 24 + (hash(i, 2) - .5) * 14 + age * 5), age < .35 && i % 3 === 0 ? 2 : 0, i % 2 ? '#ffe27a' : '#ffffff');
    }
    outlined(() => {
      // çuval ve içinden taşan hediyeler
      rect(y % 2 ? 33 : 34, y + 1, 7, 7, '#3ee08a'); rect(37, y + 1, 1, 7, '#fff4cf');
      rect(41, y - 1, 6, 8, '#4da6ff'); rect(43, y - 1, 2, 8, '#ffe27a');
      round(31, y + 5, 19, 16, 6, '#b98250');
      round(33, y + 6, 9, 9, 4, '#d6a26c');
      rect(34, y + 6, 13, 2, '#7a4a2c');
      // gövde ve sallanan el
      round(46, y + 9, 14, 13, 5, '#e0303f');
      const wave = Math.floor(t * 4) % 2 * 2;
      line([57, y + 13], [61 + wave, y + 9], '#e0303f', 3);
      rect(61 + wave, y + 7, 4, 2, '#ffffff'); rect(62 + wave, y + 3, 3, 4, '#2f9e5c');
      sprite(HEAD, 47, y - 1);
      // külahın ucu rüzgârda geriye savrulur
      const flap = Math.round(Math.sin(t * 9));
      poly([[52, y - 1], [48, y - 3], [43, y + flap], [45, y + 2 + flap], [49, y + 3]], '#e0303f');
      rect(41, y + flap, 3, 3, '#ffffff');
    });
    outlined(() => {
      // kızak: arkası yüksek, önü kıvrık
      const body: Pt[] = [[28, y + 11], [32, y + 11], [35, y + 18], [60, y + 18], [64, y + 13], [68, y + 13], [68, y + 17], [63, y + 28], [35, y + 28], [30, y + 22]];
      poly(body, '#d62839');
      poly([[31, y + 23], [66, y + 23], [63, y + 28], [35, y + 28]], '#a81e34');
      line([28, y + 11], [32, y + 11], '#ffd45c'); line([32, y + 11], [35, y + 17], '#ffd45c');
      line([35, y + 17], [60, y + 17], '#ffd45c'); line([60, y + 17], [64, y + 12], '#ffd45c'); line([64, y + 12], [68, y + 12], '#ffd45c');
      for (const x of [40, 48, 56]) rect(x, y + 21, 2, 2, '#ffe27a');
      for (const x of [39, 58]) rect(x, y + 28, 2, 4, '#c8892c');
      rect(30, y + 32, 38, 2, '#ffd45c');
      line([68, y + 31], [71, y + 28], '#ffd45c', 2); line([71, y + 28], [69, y + 25], '#ffd45c', 1);
    });
    // dizginler geyiklerin arkasında kalır
    let from: Pt = [66, y + 15];
    for (const d of deer) {
      const to: Pt = [d.x + 6, d.y + 9];
      line(from, to, '#ffd45c');
      from = to;
    }
    outlined(() => deer.forEach((d, i) => {
      sprite(DEER, d.x, d.y);
      sprite(LEGS[(Math.floor(t * 8) + i) % 4]!, d.x, d.y + DEER.length);
      rect(d.x + 16, d.y + 6, i === 2 ? 2 : 1, i === 2 ? 2 : 1, i === 2 ? '#ff3b4e' : '#3a2018');
    }));
    // en öndekinin burnu parlar
    const lead = deer[2]!;
    if (Math.sin(t * 6) > 0) twinkle(lead.x + 16, lead.y + 6, 2, '#ff8a96');
  });
}

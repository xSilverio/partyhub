// Çiftlik oyunu tarzında özgün karakterler: 16×32 piksellik figür, iri baş, bantlı saç parlaması,
// iki katlı göz ve her malzemenin kendi koyu tonunda kontur. Ekrana 2 kat basılır.
// Her harf bir malzeme; nokta boş.
import { dither, rect } from './kit';

const art = (s: string) => s.trim().split(/\s+/);

const FACE = art(`
  ....ssssssss.... ...ssssssssss... ...ssssssssss... ...ssssssssss... ..dssssssssssd.. ..dssssssssssd..
  ...ssssssssss... ...ssssssssss... ...dssssssssd... ....ddssssdd.... ......dddd......`); // 6. satırdan

const BODY = art(`
  ...kccccccccC... ..kcCccccccCcC.. ..kcCccccccCcC.. ..kcCccccccCcC.. ..ccCccccccCCC..
  ..ssCccccccCss.. ..ssCooggooCss.. ....pppppppp....`); // 17. satırdan
const STAND = art(`
  ....pppPPppp.... ....ppP..ppP.... ....ppP..ppP.... ....ppP..ppP.... ....bbB..bbB.... ...bbbB..bbbB...
  ................`); // 25. satırdan (son satır boş)
const STEP = art(`
  ....pppPPppp.... ....ppP..ppP.... ....ppP..ppP.... ....ppP..bbB.... ....bbB..bbbB... ...bbbB.........
  ................`);

/** Kıyafet ayrıntıları, 17. satırdan gövdenin üstüne basılır. */
const OUTFIT = {
  cardigan: art(`......nnnn...... .......nn....... ........g....... ................ ........g.......`),
  hoodie: art(`.....CCddCC..... ......n..n...... ......n..n...... ................ .....CCCCCC.....`),
  jacket: art(`......nnnn...... ......knNC...... .......nN....... .......nN....... .......nN....... .......nN.......`),
  overalls: art(`.....p....P..... .....p....P..... .....g....g..... .....pppppP..... .....ppPPpP..... .....ppppPP.....`),
  apron: art(`......n..n...... .....nnnnnN..... .....nnnnnN..... .....nnaanN..... ....nnnnnnNN.... ....nnnnnnNN....`),
  vest: art(`....aaannaAA.... ....aaannaAA.... ....aaagaAAA.... ....aaaaAAAA.... ....aaagaAAA.... ....aaaaAAAA....`),
};

/** Saç ve başlıklar, 0. satırdan. */
const HAIR = {
  long: art(`
    ................ .....hhhhhh..... ...hhjjjhhhhh... ..hjjhhhhhhhhh.. ..hjhhhhhjjhhh.. .hhhhhhhhhhhhHH.
    .hhhhhHHhhhhhHH. .hhhHH..HHhhhHH. .hhH......HHhHH. .hh.........hHH. .hh..........HH. .hh..........HH.
    .hj..........HH. .hh..........HH. .hhh........HHH. ..hh........HH..`),
  curly: art(`
    .....hh.hh...... ...hhjjhjjhh.... ..hjjhhhhhjjhh.. .hjhhhjhhhhhhhh. .hhhjhhhhjhhhHh. hjhhhhhhhhhhhhHh
    hhhhHhhhHhhhHhHH hhHHH.HH.HH.HHHH hjH..........hHH hhH..........hHH .hh..........HH. hjH..........hHH
    hhH..........HHH .HH..........HH.`),
  short: art(`
    ................ ......hh..h..... ....hhjjhhhh.... ...hjjhhhhjhh... ..hjjhhhhhhjhh.. ..hjhhhhHhhhhH..
    ..hhhhHhhHhhhH.. ..hhHHhhH.HhHH.. ..hH..H.....HH.. ..h..........H.. ..H..........H..`),
  cap: art(`
    ................ .....cccccc..... ...cckkcccccc... ..ckkccnncccCC.. ..ccccnnnnccCC.. ..cccccnnccccC..
    .CCCCCCCCCCCCCC. ..hHHHHHHHHHHH.. ..hh.h......hH.. ..h..........H.. ..H..........H..`),
  bun: art(`
    ......hhhh...... .....hjjhhH..... .....hhhhHH..... ...hhhggggHhh... ..hjjhhhhhhhhh.. ..hjhhhhhhhhhH..
    ..hhhhhHHhhhhH.. ..hhHHH..HHhHH.. ..hH........HH.. ..hH........hH.. ..hH........hH.. ..hH........hH..
    ..hH........hH.. ...h........H...`),
  elder: art(`
    ................ ................ ......ssss...... ....sstsssss.... ...ssttsssssd... ..hhssssssssHH..
    .hhhssssssssHHH. .hhHssssssssHHH. .hh..........HH. .hh..........HH. .hh..........HH. ..h..........H..
    ..h..........H.. ...hhhHHHHhhh... ...hjhhhhhhhH... ...hhjhhhhhhH... ....hhjhhhhH.... .....hhhhHH.....
    ......hhHH......`),
};
/** Uzun saçın omuz arkasında kalan kısmı, 12. satırdan. */
const BEHIND = Array.from({ length: 10 }, (_, i) => (i < 8 ? '.hhhhhhhhhhhhHH.' : i < 9 ? '..hhhhhhhhhhHH..' : '...HH......HH...'));

type Tri = [string, string, string]; // orta, gölge, parlama

export interface Look {
  hair: keyof typeof HAIR;
  hairColor: Tri;
  /** orta, gölge, kontur */
  skin?: Tri;
  eyes: string;
  shirt: Tri;
  outfit: keyof typeof OUTFIT;
  accent?: [string, string];
  pants?: [string, string];
  /** saç ve giysi konturu */
  ink: [string, string];
  extra?: 'freckles' | 'glasses' | 'earrings' | 'scarf';
}

export type Mood = 'idle' | 'happy' | 'shock' | 'point';

const SKIN: Tri = ['#ffc18a', '#e2875c', '#8c3b2c'];
const W = 24, H = 34, OX = 4, OY = 1;

/**
 * Karakteri ayakları (x, y) noktasında olacak şekilde çizer.
 * `look`: bakış yönü (-1, 0, 1); `step`: yürüme karesi; `mood: point` kolunu `look` yönüne uzatır.
 */
export function person(x: number, y: number, who: Look, mood: Mood = 'idle', look = 0, step = false) {
  const skin = who.skin ?? SKIN, pants = who.pants ?? ['#3d5fb0', '#2a3d7c'];
  const accent = who.accent ?? ['#e8506a', '#b02c50'];
  const [hairInk, clothInk] = who.ink;
  const colors: Record<string, string> = {
    s: skin[0], d: skin[1], t: '#ffe0b8', h: who.hairColor[0], H: who.hairColor[1], j: who.hairColor[2],
    c: who.shirt[0], C: who.shirt[1], k: who.shirt[2], n: '#fff0d4', N: '#d8b894', a: accent[0], A: accent[1],
    p: pants[0], P: pants[1], b: '#96522c', B: '#5e2c1c', o: '#6e3420', g: '#ffd23c',
    l: '#2c1420', e: who.eyes, w: '#ffffff', m: '#a0384a', r: '#f7886c', f: '#7c8cc4', x: '#9be4fb',
  };
  const inks: Record<string, string> = {};
  for (const key of 'sdt') inks[key] = skin[2];
  for (const key of 'hHj') inks[key] = hairInk;
  for (const key of 'cCknNaAog') inks[key] = clothInk;
  for (const key of 'pP') inks[key] = '#1c2050';
  for (const key of 'bB') inks[key] = '#321410';
  inks.x = '#2f5f9c';

  const cells = new Array<string>(W * H).fill('');
  const set = (col: number, row: number, k: string) => {
    const i = col + OX, j = row + OY;
    if (i >= 0 && i < W && j >= 0 && j < H) cells[j * W + i] = k === '.' ? '' : k;
  };
  const stamp = (rows: string[], from: number) =>
    rows.forEach((line, j) => [...line].forEach((k, i) => k !== '.' && set(i, from + j, k)));
  const points = mood === 'point' && look !== 0;

  if (who.hair === 'long') stamp(BEHIND, 12);
  stamp(BODY, 17);
  stamp(step ? STEP : STAND, 25);
  stamp(OUTFIT[who.outfit], 17);
  if (who.extra === 'scarf') stamp(art(`....aaaaaaaa.... ....AAAAAAAA.... .........aA..... .........aA.....`), 16);
  if (points) {
    // yandaki kol kalkar, yerine omuzdan seçilene uzanan kol gelir
    const mirror = (col: number) => (look > 0 ? col : 15 - col);
    for (let row = 18; row <= 23; row++) for (let col = 13; col <= 14; col++) set(mirror(col), row, '.');
    for (const [col, row] of [[12, 18], [13, 18], [14, 17], [15, 17], [16, 16]] as const) { set(mirror(col), row, 'c'); set(mirror(col), row + 1, 'C'); }
    for (const [col, row] of [[17, 15], [17, 16], [18, 15], [19, 15]] as const) set(mirror(col), row, 's');
  }
  stamp(FACE, 6);
  stamp(HAIR[who.hair], 0);

  // gözler: üstte koyu kirpik, altta renkli iris, yanında beyaz
  const g = Math.sign(look);
  for (const [white, iris] of [[5, 6], [10, 9]] as const) {
    const a = white + g, b = iris + g;
    if (mood === 'happy') { set(b, 10, 'l'); set(a, 10, 'l'); set(a + (a < b ? -1 : 1), 11, 'l'); set(b + (b > a ? 1 : -1), 11, 'l'); continue; }
    set(a, 9, 'l'); set(b, 9, 'l');
    if (mood === 'shock') { set(a, 8, 'l'); set(b, 8, 'l'); set(a, 9, 'w'); set(b, 9, 'w'); }
    set(a, 10, 'w'); set(b, 10, 'l'); set(a, 11, 'w'); set(b, 11, 'e');
  }
  if (who.extra === 'glasses') {
    for (const col of [4, 11]) { set(col + g, 10, 'f'); set(col + g, 11, 'f'); }
    set(7 + g, 10, 'f'); set(8 + g, 10, 'f');
    for (const col of [5, 6, 9, 10]) set(col + g, 12, 'f');
  }
  const cheek = who.extra === 'freckles' ? 'd' : 'r';
  set(4 + g, 12, cheek); set(11 + g, 12, cheek);
  if (who.extra === 'freckles') { set(5 + g, 13, 'd'); set(10 + g, 13, 'd'); }
  if (who.extra === 'earrings') for (const col of [2, 13]) { set(col, 12, 'g'); set(col, 13, 'g'); }
  if (mood === 'shock') { for (const col of [7, 8]) { set(col + g, 13, 'l'); set(col + g, 14, 'm'); } set(14, 4, 'x'); set(14, 5, 'x'); set(15, 5, 'x'); set(14, 6, 'w'); set(15, 6, 'x'); }
  else if (mood === 'happy') { for (const col of [6, 7, 8, 9]) set(col + g, 13, 'm'); set(7 + g, 14, 'm'); set(8 + g, 14, 'm'); }
  else if (who.hair !== 'elder') { set(7 + g, 13, 'm'); set(8 + g, 13, 'm'); }

  dither(x, y, 16, 3, '#1a1c4a');
  const left = Math.round(x) - (OX + 8) * 2, top = Math.round(y) - (OY + 31) * 2;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const n = j * W + i;
    let color = colors[cells[n]!];
    // boş hücre: komşu malzemenin koyu tonunda kontur
    if (!color) {
      const near = (i > 0 && cells[n - 1]) || (i < W - 1 && cells[n + 1]) || (j > 0 && cells[n - W]) || (j < H - 1 && cells[n + W]);
      if (near) color = inks[near] ?? '#3b1f2b';
    }
    if (color) rect(left + i * 2, top + j * 2, 2, 2, color);
  }
}

export const CAST: Look[] = [
  { hair: 'long', hairColor: ['#d9562a', '#9c2c22', '#ff9448'], eyes: '#2f9a58', shirt: ['#3f9a54', '#24664a', '#76c862'], outfit: 'cardigan', pants: ['#6a4a8c', '#48305e'], ink: ['#54101c', '#123028'], extra: 'freckles' },
  { hair: 'curly', hairColor: ['#54305c', '#341c42', '#8e528c'], skin: ['#b8724a', '#8a4a34', '#4a1c1a'], eyes: '#a8642c', shirt: ['#f29a2c', '#c25e1c', '#ffcc58'], outfit: 'hoodie', ink: ['#1c0c28', '#6a2410'], extra: 'earrings' },
  { hair: 'cap', hairColor: ['#8c4c28', '#5e2c1c', '#c07838'], eyes: '#3a68b0', shirt: ['#d63c50', '#98203e', '#ff7868'], outfit: 'jacket', pants: ['#4c4a70', '#33304e'], ink: ['#34140c', '#4c0c24'] },
  { hair: 'short', hairColor: ['#ffc23c', '#d07a24', '#ffee8c'], eyes: '#2484c0', shirt: ['#48a4dc', '#2866ac', '#8cd4f4'], outfit: 'overalls', pants: ['#8a5c40', '#603a2c'], ink: ['#6e3410', '#14305c'] },
  { hair: 'bun', hairColor: ['#a44cc0', '#6c2a8c', '#e08ce8'], eyes: '#8838a8', shirt: ['#f07898', '#c04470', '#ffb0bc'], outfit: 'apron', ink: ['#38104c', '#701c40'], extra: 'glasses' },
  { hair: 'elder', hairColor: ['#dcd8ec', '#a298bc', '#ffffff'], eyes: '#4a7490', shirt: ['#e0bc84', '#ac8258', '#f8dcac'], outfit: 'vest', accent: ['#66904c', '#466834'], pants: ['#54506c', '#38344c'], ink: ['#54486c', '#402418'] },
];

// Çiftlik oyunu havasında özgün karakterler: iri baş, hacimli saç, iki piksellik gözler, sıcak koyu kontur.
// Her harf bir renk; nokta boş. Gövde 16 piksel genişliğinde, ekrana 2 kat basılır.
import { dither, rect } from './kit';

const art = (s: string) => s.trim().split(/\s+/);

/** Saç altında kalan yüz; 4. satırdan başlar. */
const FACE = art(`
  ...oossssssoo... ..osssssssssso.. ..osssssssssso.. ..osssssssssso.. ..osssssssssso..
  ..osssssssssso.. ..osssssssssso.. ..orrssssssrro.. ..ossssmmsssso.. ...osssssssso...
  ....oSSSSSSo.... ......oSSo......`);

const HAIR = {
  short: art(`
    .....oooooo..... ...oohhjjhhoo... ..ohhjjhhhhhho.. .ohhjhhhhhhhhho. .ohhhhhhhhhhhho.
    .ohhhHhhhHHhhho. .ohHHhH..H.HHho. .ohH........Hho. ..oH........Ho..`),
  long: art(`
    .....oooooo..... ...oohhjjhhoo... ..ohjjhhhhhhho.. .ohjjhhhhhhhhho. .ohhhhhhhhhhhho.
    .ohhhhhhhHhhhho. .ohhhHHHH..Hhho. .ohH........Hho. .ohH........Hho. .ohH........Hho.
    .ohH........Hho. .ohH........Hho. .ohH........Hho. .ohHo......oHho. .ohhHo....oHhho.
    .ohhhHo..oHhhho. .oHHHHo..oHHHHo. ..oooo....oooo..`),
  bun: art(`
    ......oooo...... .....ohjjho..... ...ooHHHHHHoo... ..ohhjjhhhhhho.. .ohhjhhhhhhhhho.
    .ohhhhhhHHhhhho. .ohhHH.....HHho. .ohH........Hho. ..oH........Ho..`),
  curly: art(`
    ...oo.oooo.oo... ..ohjohjjhohjo.. .ohjhhhhjhhhhho. ohhhhhjhhhhjhhho ohjhhhhhhhhhhhho
    .ohhHhhHhhHhhho. ohhHH.H..H.HHhho ohjH........Hjho .ohh........hho. ohHo........oHho
    .oo..........oo.`),
  cap: art(`
    .....oooooo..... ...ookkllkkoo... ..okkllkkkkkko.. ..okkkkkkkkkko.. .oKKKKKKKKKKKKo.
    .ohhooooooooHho. .ohH........Hho. .ohH........Hho. ..oH........Ho..`),
  elder: art(`
    ................ .....oooooo..... ...oosttsssoo... ..ostsssssssso.. ..osssssssssso..
    .ohhsssssssshho. .ohhHHssssHHhho. .ohH........Hho. .ohh........hho. ................
    ................ ..oh........ho.. ..ohhhhHHhhhho.. ..ohhhhmmhhhho.. ...ohhhhhhhho...
    ....ohhHHhho.... .....oooooo.....`),
};

const BODY = art(`
  ....ocwwwwco.... ..ooccccccccoo.. .occocccccCocco. .occocccccCocco. .oCCocccccCoCCo.
  .ossoCccccCosso. .ooooeeyyeeoooo. ....oppppppo....`);
const STAND = art(`....opPooPpo.... ....opPooPpo.... ...obbBooBbbo... ...oooo..oooo...`);
const STEP = art(`....opPooPpo.... ...obbBooPpo.... ...oooooobbBo... .........oooo...`);

export interface Look {
  hair: keyof typeof HAIR;
  /** orta, gölge, parlama */
  hairColor: [string, string, string];
  skin?: [string, string, string];
  shirt: [string, string];
  pants?: [string, string];
}

export type Mood = 'idle' | 'happy' | 'shock' | 'point';

const OUTLINE = '#3b1f2b';

/**
 * Karakteri ayakları (x, y) noktasında olacak şekilde çizer.
 * `look`: bakış yönü (-1, 0, 1); `step`: yürüme karesi; `mood: point` kolunu `look` yönüne uzatır.
 */
export function person(x: number, y: number, who: Look, mood: Mood = 'idle', look = 0, step = false) {
  const skin = who.skin ?? ['#ffcb9c', '#dc8f68', '#ffe4c4'];
  const pants = who.pants ?? ['#3f5a9c', '#2c3d70'];
  const colors: Record<string, string> = {
    o: OUTLINE, s: skin[0], S: skin[1], t: skin[2], r: '#f59a86', m: '#a8485a',
    h: who.hairColor[0], H: who.hairColor[1], j: who.hairColor[2], k: who.shirt[0], K: who.shirt[1], l: '#ffffff',
    c: who.shirt[0], C: who.shirt[1], w: '#fff1d8', e: '#6b3f2a', y: '#ffd45c', p: pants[0], P: pants[1], b: '#8a5232', B: '#5e351f',
  };
  const left = x - 16, top = y - 58;
  const px = (col: number, row: number, c: string, w = 1, h = 1) => rect(left + col * 2, top + row * 2, w * 2, h * 2, c);
  const stamp = (rows: string[], from: number) =>
    rows.forEach((line, j) => [...line].forEach((k, i) => colors[k] && px(i, from + j, colors[k]!)));

  dither(x, y, 17, 3, '#1a1c4a');
  // uzun saç omuzların arkasına dökülür: önce gövde, sonra baş
  stamp([...BODY, ...(step ? STEP : STAND)], 16);
  stamp(FACE, 4);
  stamp(HAIR[who.hair], 0);

  const eyes = [5 + look, 10 + look];
  for (const [i, col] of eyes.entries()) {
    if (mood === 'happy') { px(col, 9, OUTLINE); px(col - 1, 10, OUTLINE); px(col + 1, 10, OUTLINE); continue; }
    px(col, 9, OUTLINE, 1, mood === 'shock' ? 3 : 2);
    px(col + (i ? 1 : -1), 9, '#ffffff', 1, mood === 'shock' ? 2 : 1);
  }
  // kaşlar saç rengiyle
  for (const col of eyes) px(col - 1, mood === 'shock' ? 7 : 8, who.hairColor[1], 3, 1);
  if (mood === 'shock') { px(7, 12, OUTLINE, 2, 2); px(7, 13, '#e0607a', 2, 1); px(15, 3, '#9be4fb', 1, 2); px(15, 5, '#ffffff'); }

  if (mood === 'point' && look) {
    // omuzdan seçilene uzanan kol
    const from = look > 0 ? 12 : 2;
    for (let i = 0; i < 6; i++) { px(from + look * i, 19 - i * .5, OUTLINE, 2, 3); }
    for (let i = 0; i < 5; i++) px(from + look * i, 19.5 - i * .5, i > 3 ? skin[0] : who.shirt[0], 2, 2);
    px(from + look * 6, 16.5, skin[0], 2, 1);
  }
}

export const CAST: Look[] = [
  { hair: 'long', hairColor: ['#a8462c', '#73281f', '#e07a45'], shirt: ['#5fae5a', '#3b7a48'] },
  { hair: 'curly', hairColor: ['#3a2a3e', '#22172a', '#66466a'], skin: ['#b87a52', '#8a5238', '#d89a6e'], shirt: ['#f0a23c', '#bd6a28'] },
  { hair: 'cap', hairColor: ['#7a4a2a', '#54301c', '#a86c3c'], shirt: ['#d9485a', '#9c2c44'] },
  { hair: 'short', hairColor: ['#f0c05a', '#c4873a', '#ffe59a'], shirt: ['#4a9ad8', '#2f66a8'], pants: ['#7a5a44', '#54392c'] },
  { hair: 'bun', hairColor: ['#8a4aa8', '#5c2c78', '#c082d8'], shirt: ['#f08098', '#bc4c6c'] },
  { hair: 'elder', hairColor: ['#d8d4e4', '#a49cb8', '#ffffff'], shirt: ['#8a6a4a', '#5e4432'], pants: ['#4a4a5e', '#32323f'] },
];

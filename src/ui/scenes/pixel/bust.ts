// Ayrıntılı yüz portresi (40×40 iri piksel): benzerlik burada görülür. Küçük karakterle aynı Look'u okur, düz üç tonla boyanır.
// Büyük şekiller 128'lik ölçüyle verilir ve küçültülür; yüz ayrıntıları doğrudan 40'lık ızgaraya basılır.
import type { Look } from '../../../avatar';
import { hash } from './kit';
import { begin, column, decal, dot, finish, limb, oval, paint } from './paint';
import { fringeDepth, keyOf } from './people';

type BustMood = 'idle' | 'happy' | 'shock';
const DARK = '#2a1424', INK = '#5c1c30', GOLD = '#f4c83c', WHITE = '#f8f4f8';
/** Portrenin kenarı, piksel. */
export const BUST = 40;
/** 128'lik ölçüden ızgaraya. */
const G = BUST / 128;
/** 128'lik ölçüde baş tepesi, çene, orta çizgi. */
const TOP = 34, CHIN = 100, C = 64;
/** Tepeden çeneye yedi noktada yarı genişlik. */
const FACES: Record<Look['face'], number[]> = {
  oval: [17, 25, 28, 28, 25, 17, 8],
  round: [18, 27, 30, 30, 28, 21, 10],
  square: [19, 27, 28, 28, 28, 24, 16],
  heart: [20, 28, 30, 28, 23, 13, 5],
  long: [16, 24, 26, 26, 24, 18, 9],
  diamond: [14, 22, 28, 30, 25, 15, 7],
  pointed: [17, 25, 28, 28, 23, 12, 3],
  full: [20, 29, 31, 32, 32, 26, 15],
};
const AT = [0, 0.13, 0.33, 0.55, 0.77, 0.92, 1];

/** Üst ve alt göz kapağının içten dışa satırları (iri piksel). */
const EYES: Record<Look['eyes'], [number[], number[]]> = {
  almond: [[1, 0, 0, 0], [1, 2, 2, 1]],
  round: [[0, -1, -1, 0], [2, 2, 2, 2]],
  big: [[-1, -2, -2, -1], [2, 2, 2, 2]],
  narrow: [[1, 1, 1, 1], [1, 2, 2, 1]],
  upturned: [[1, 0, 0, -1], [2, 2, 2, 0]],
  downturned: [[0, 0, 0, 1], [1, 2, 2, 2]],
  sleepy: [[1, 1, 1, 1], [2, 2, 2, 2]],
  lashes: [[0, -1, -1, 0], [1, 2, 2, 1]],
  hooded: [[1, 1, 1, 1], [2, 2, 2, 1]],
  small: [[0, 0, 0], [1, 1, 1]],
  cross: [[-1, -2, -2, -1], [2, 2, 2, 2]],
};
/** Kaşın içten dışa satırları ve kalınlığı. */
const BROWS: Record<Exclude<Look['brows'], 'none'>, [number[], number]> = {
  straight: [[0, 0, 0, 0, 0], 1],
  arched: [[1, 0, -1, -1, 0], 1],
  thick: [[-1, -1, -1, -1, 0], 2],
  thin: [[0, 0, 0, 0, 1], 1],
  raised: [[-1, -2, -2, -2, -1], 1],
  angry: [[1, 1, 0, 0, -1], 1],
  bushy: [[-1, -2, -1, -2, -1], 2],
  short: [[9, 0, 0, 0, 9], 1],
  uni: [[0, 0, 0, 0, 0], 1],
};

const blend = (a: string, b: string, k: number) =>
  '#' + [1, 3, 5].map((i) => { const p = parseInt(a.slice(i, i + 2), 16); return Math.round(p + (parseInt(b.slice(i, i + 2), 16) - p) * k).toString(16).padStart(2, '0'); }).join('');

function build(who: Look, mood: BustMood): HTMLCanvasElement {
  begin(BUST * 2, BUST * 2, true, G * 2);
  const { skin, hairColor: hair, shirt, accent } = who, hs = who.hair;
  const curve = FACES[who.face], chin = CHIN + (who.face === 'long' ? 5 : 0);
  const half = (y: number) => {
    const k = Math.max(0, Math.min(1, (y - TOP) / (chin - TOP)));
    const i = Math.max(1, AT.findIndex((a) => a >= k)), f = (k - AT[i - 1]!) / (AT[i]! - AT[i - 1]!);
    return curve[i - 1]! + (curve[i]! - curve[i - 1]!) * (k > 0.75 ? f * f * 0.4 + f * 0.6 : 1 - (1 - f) * (1 - f) * 0.4 - (1 - f) * 0.6);
  };
  const wide = Math.max(...curve);
  const wrapped = who.hat === 'scarf' || who.hat === 'turban';
  const lidded = ['cap', 'backcap', 'beanie', 'straw', 'fedora', 'cowboy', 'tophat', 'bucket', 'beret', 'bandana'].includes(who.hat);

  /** 40'lık ızgaraya basan araçlar: serbest ve ortaya göre aynalı. */
  const D = (x: number, y: number, w: number, h: number, c: string, tone = 2) => dot(Math.round(x) * 2, Math.round(y) * 2, w * 2, h * 2, c, tone);
  const M = (dx: number, y: number, w: number, h: number, c: string, tone = 2) => { D(20 + dx, y, w, h, c, tone); D(20 - dx - w, y, w, h, c, tone); };

  // ---- saçın dokusu ----
  const vol = hs.tex === 'curly' ? 5 : hs.tex === 'straight' ? 2 : 3;
  const cropped = hs.kind === 'buzz' || hs.kind === 'shadow';
  const R = wide + (cropped ? 1 : vol + (lidded ? Math.min(hs.top, 1) : hs.top) * 1.6);
  const crown = TOP - (cropped ? 3 : 7 + hs.top * 3 + (hs.fringe === 'spiky' ? -2 : 0));
  const texture = (id: number, down = false) => {
    const cell = (x: number, y: number, fx: number, fy: number) => { const row = Math.floor(y / fy); return [((x + (row & 1) * fx / 2) % fx) / fx - 0.5, (y % fy) / fy - 0.5] as const; };
    if (hs.tex === 'curly') {
      decal(id, hair, (x, y) => { const [u, v] = cell(x + 200, y + 200, 13, 12); return u * u + v * v > 0.16 && u + v > -0.1; }, -1);
      decal(id, hair, (x, y) => { const [u, v] = cell(x + 200, y + 200, 13, 12); return u * u + v * v < 0.11 && u < 0 && v < 0; }, 1);
    } else if (hs.tex === 'dreads') {
      decal(id, hair, (x, y) => ((x - C) * (down ? 1 : 1 - (y - crown) / 400) + 300) % 10 < 3, -1);
      decal(id, hair, (x, y) => (y + Math.floor((x + 300) / 10) * 4) % 10 < 3, -1);
    } else if (hs.tex === 'rows') {
      // başa yapışık örgü sıraları, arada deri görünür
      const lane = (x: number, y: number) => (down ? (x + 300) / 9 : Math.atan2(x - C, y - crown + 30) * 6 + 40.15);
      decal(id, blend(skin, hair, down ? 1 : 0.4), (x, y) => lane(x, y) % 1 < 0.3, down ? -2 : 0);
      decal(id, hair, (x, y) => lane(x, y) % 1 >= 0.3 && (Math.floor(y * G) + Math.floor(lane(x, y))) % 3 === 0, -1);
    } else {
      // teller tepeden yelpaze gibi iner
      const ray = (x: number, y: number) => {
        const sway = hs.tex === 'wavy' ? Math.sin(y * 0.2) * 3 : 0;
        return down ? (x + sway) / 7 : Math.atan2(x + sway - C, y - crown + 22) * 6;
      };
      decal(id, hair, (x, y) => { const r = ray(x, y) + 40; return r % 1 < 0.34 && hash(Math.floor(r), 3) > 0.3; }, -1);
      decal(id, hair, (x, y) => { const r = ray(x, y) + 40; return !down && Math.abs(y - (crown + 13 + ((x - C) / R) ** 2 * 14)) < 2 + hash(Math.floor(r * 2), 9) * 3 && Math.abs(x - C) < R * 0.72; }, 1);
    }
    if (who.streak) decal(id, who.streak, (x, y) => { const r = (down ? (x + (hs.tex === 'wavy' ? Math.sin(y * 0.2) * 3 : 0)) / 7 : Math.atan2(x - C, y - crown + 22) * 6) + 40; return hash(Math.floor(r), 21) > 0.66; });
  };
  const bump = (v: number) => (hs.tex === 'curly' ? Math.abs(Math.sin(v * 0.3)) * 5 : hs.tex === 'wavy' ? Math.sin(v * 0.24) * 2.4 : 0);

  // ---- arka plan parçaları ----
  if (who.prop === 'guitar') { limb(104, 128, 5, 118, 74, 4, '#6a3a22'); oval(119, 68, 7, 9, '#4a2a1c'); D(35, 20, 1, 1, GOLD, 3); D(38, 22, 1, 1, GOLD, 3); }
  if (!wrapped && hs.back) {
    const afro = hs.tex === 'curly' && hs.fringe === 'high';
    const end = [0, chin + 4, 114, 124, 140][hs.back]!, id = afro ? oval(C, 60, R + 9, 52, hair, (x, y) => ((x - C) / (R + 9)) ** 2 + ((y - 60) / 52) ** 2 < 1 - Math.abs(Math.sin(Math.atan2(y - 60, x - C) * 9)) * 0.1) : paint(hair, [C - R - 10, crown, C + R + 10, end], (x, y) => {
      if (y < TOP + 8 || y > end - (hs.back < 4 ? Math.abs(Math.sin(x * 0.5)) * 5 : 0)) return null;
      const w = R + 1 + (hs.tex === 'curly' ? 4 : 0) + bump(y) - (y > end - 14 ? (y - end + 14) * 0.5 : 0);
      const u = (x - C) / w;
      return Math.abs(u) <= 1 ? [u * 0.9, 0.35] : null;
    });
    texture(id, true);
  }
  if (!wrapped && hs.tie) {
    const lumps = (list: [number, number, number, number][]) => list.forEach(([x, y, a, b]) => texture(oval(C + x, y, a, b, hair), true));
    const tail = (x1: number, y1: number, x2: number, y2: number, a = 9, b = 5) => { texture(limb(C + x1, y1, a * 0.7, C + x2, y2, a, hair), true); texture(limb(C + x2, y2, a, C + x2 + Math.sign(x2) * 2, y2 + 20, b * 0.6, hair), true); };
    const high = lidded ? crown + 14 : crown;
    switch (hs.tie) {
      case 'pony': tail(R - 6, 46, R + 9, 82); break;
      case 'sidepony': tail(R - 8, 84, R - 2, 104, 8); break;
      case 'highpony': if (!lidded) lumps([[4, crown - 2, 13, 9]]); tail(16, high, R + 9, 58, 10); break;
      case 'topbun': if (!lidded) lumps([[0, crown - 3, 15, 12]]); break;
      case 'messybun': if (!lidded) lumps([[-8, crown - 1, 10, 10], [9, crown, 11, 10], [0, crown - 5, 13, 11]]); break;
      case 'lowbun': lumps([[R - 4, 82, 11, 12]]); break;
      case 'twinbuns': if (!lidded) lumps([[-22, crown + 2, 13, 12], [22, crown + 2, 13, 12]]); break;
      case 'twintails': tail(R - 4, 52, R + 11, 84); tail(4 - R, 52, -R - 11, 84); break;
    }
  }

  // ---- boyun, omuz, giysi ----
  const s = who.body.shoulder + (who.body.waist > 5 ? 0.6 : 0), neck = 9 + s * 0.9;
  column(C, chin - 12, 118, (k) => neck + (k > 0.8 ? (k - 0.8) * 20 : 0), skin);
  const reach = 20 + s * 6;
  const bare = who.outfit === 'tank';
  const torso = (c: string) => paint(c, [0, 100, 128, 128], (x, y) => {
    const k = (y - 105) / 14, w = k < 0 ? 0 : neck + 3 + (reach - neck - 3) * Math.min(1, Math.sqrt(k)), u = (x - C) / Math.max(1, w);
    if (k < 0 || Math.abs(u) > 1) return null;
    return Math.abs(x - C) < neck + 1 && y < 108 + (1 - ((x - C) / (neck + 1)) ** 2) * 5 ? null : [u * 0.85, 0.05];
  });
  const id = torso(bare ? skin : shirt);
  clothes(who, id, neck, D, M);
  if (bare) decal(id, shirt, (x, y) => Math.abs(x - C) < neck + 9 && Math.abs(x - C) > neck - 2 || y > 119 && Math.abs(x - C) < neck + 12);
  neckwear(who, D, M);
  if (who.prop === 'backpack') { const x = Math.round(neck * G) + 3; M(x, 34, 2, 6, accent, 1); M(x, 34, 1, 6, accent, 3); }

  // ---- baş ----
  if (who.hat !== 'scarf') for (const d of [-1, 1]) {
    oval(C + d * (half(70) + 1), 71, 5, 8, skin);
    D(20 + d * (half(70) * G + 0.5) - 0.5, 21, 1, 2, skin, 0);
  }
  const head = paint(skin, [C - 34, TOP, C + 34, chin], (x, y) => {
    if (y < TOP || y > chin) return null;
    const w = half(y), u = (x - C) / w, k = (y - TOP) / (chin - TOP);
    return Math.abs(u) <= 1 ? [u * 0.78, k < 0.2 ? (k - 0.2) * 2 : k > 0.86 ? (k - 0.86) * 4.6 : 0] : null;
  }, 3);
  features(who, head, mood, half, chin, D, M);

  // ---- ön saç ----
  if (!wrapped) frontHair();
  if (!wrapped && hs.tie) {
    const band = (d: number, y: number) => D(20 + d * R * G - (d < 0 ? 1 : 2), y, 3, 1, accent, 3);
    if (hs.tie === 'pony') band(1, 13);
    if (hs.tie === 'twintails') { band(1, 15); band(-1, 15); }
    if (hs.tie === 'topbun' && !lidded) M(0, crown * G + 1, 3, 1, accent, 3);
    if (hs.tie === 'halfup' && !lidded) { const k = oval(C, crown - 1, 9, 7, hair); texture(k, true); }
    const braid = (d: number) => {
      for (let y = 80; y < 122; y += 8) { const n = oval(C + d * (R - 5), y, 7, 6, hair); decal(n, hair, (x, yy) => Math.abs(yy - y - Math.abs(x - C - d * (R - 5)) * 0.6 + 2) < 1.2, -1); }
      D(20 + d * (R - 5) * G - 2, 38, 4, 1, accent, 3);
    };
    if (hs.tie === 'braid' || hs.tie === 'twinbraids') braid(1);
    if (hs.tie === 'twinbraids') braid(-1);
  }
  if (who.earring !== 'none' && who.hat !== 'scarf' && who.hat !== 'turban') for (const d of who.earring === 'single' ? [1] : [-1, 1]) {
    const x = Math.round(20 + d * (half(78) + 2) * G - 0.5), c = who.earring === 'pearl' ? '#fff8f0' : GOLD;
    if (who.earring === 'hoop' || who.earring === 'single') { D(x - 1, 25, 3, 1, c, 3); D(x - 1, 26, 1, 1, c, 3); D(x + 1, 26, 1, 1, c, 1); D(x - 1, 27, 3, 1, c, 2); }
    else if (who.earring === 'drop') { D(x, 25, 1, 1, c, 3); D(x, 26, 1, 2, who.neckColor, 3); D(x, 28, 1, 1, who.neckColor, 1); }
    else if (who.earring === 'multi') { D(x, 25, 1, 1, c, 4); D(x + d, 23, 1, 1, c, 4); D(x + d, 21, 1, 1, c, 4); }
    else if (who.earring === 'pearl') D(d < 0 ? x - 1 : x, 25, 2, 2, c, 3);
    else D(x, 25, 1, 1, c, 4);
  }
  eyewear(who, D, M);
  headwear();
  held(who, D);
  if (mood === 'shock') { D(31, 10, 1, 2, '#8cdcf8', 3); D(30, 12, 3, 2, '#8cdcf8', 2); }
  return finish();

  function frontHair() {
    if (hs.kind === 'bald') { D(15, 12, 3, 1, skin, 4); D(14, 13, 1, 1, skin, 4); return; }
    const hawk = hs.tie === 'mohawk', shaved = hs.sides === 0 || cropped;
    if (hs.kind === 'shadow') { decal(head, blend(skin, hair, 0.32), (x, y) => y < TOP + 9 + Math.abs((x - C) / wide) ** 3 * 14 || Math.abs(x - C) > half(y) - 5 && y < 62); return; }
    if (hs.fade) {
      // degrade: yukarıda koyu, kulağa doğru deriye karışır
      const from = [0, 55, 48, 41][hs.fade]!;
      [0.72, 0.46, 0.22].forEach((k, i) => decal(head, blend(skin, hair, k), (x, y) => {
        const top = i ? from + (i - 1) * 7 : 0;
        return Math.abs(x - C) > half(y) - 7 && y >= top && y < from + i * 7;
      }));
    } else if (shaved) decal(head, blend(skin, hair, 0.62), (x, y) => {
      const u = (x - C) / wide;
      return (cropped || hawk) && y < TOP + 9 + Math.abs(u) ** 3 * 12 || Math.abs(x - C) > half(y) - 5 && y < 62;
    });
    if (hs.kind === 'buzz') {
      const cut = paint(blend(skin, hair, 0.8), [C - R, crown, C + R, 62], (x, y) => {
        const u = (x - C) / R, dy = (58 - y) / (58 - crown);
        const line = hs.fringe === 'peak' ? TOP + 3 + fringeDepth('peak', u, 0) * 5 : TOP + 8 + Math.abs(u) ** 4 * 14;
        return dy > 0 && u * u + dy * dy <= 1 && (y < line || !hs.fade && Math.abs(x - C) > half(y) - 3) ? [u * 0.9, -dy * 0.7] : null;
      });
      if (hs.tex === 'waves') decal(cut, blend(skin, hair, 0.8), (x, y) => Math.floor(Math.hypot((x - C) * 0.7, y - crown + 14) * G) % 3 === 0, -2);
      else decal(cut, blend(skin, hair, 0.8), (x, y) => (Math.floor(x * G) + Math.floor(y * G)) % 3 === 0, -1);
      return;
    }
    const sideEnd = [54, 66, 94, 118][hs.sides]!;
    const front = paint(hair, [C - R - 8, crown - 10, C + R + 8, sideEnd + 4], (x, y) => {
      const dx = x - C, a = Math.abs(dx), u = dx / R;
      const lock = Math.floor((x + 300) / 10), tip = Math.abs(((x + 300) % 10) / 10 - 0.5) * 2;
      if (hawk) { const w = 9 - Math.max(0, crown + 6 - y) * 0.2; return a < w && y > crown - 8 + tip * 4 && y < TOP + 10 ? [dx / w * 0.9, -0.3] : null; }
      // dış çizgi
      const spike = hs.fringe === 'spiky' ? (1 - tip) * 11 - 2 : hs.fringe === 'messy' && hs.tex === 'straight' ? (1 - tip) * 4 * hash(lock, 4) : 0;
      const lift = lidded || !hs.shape ? 0 : hs.shape === 'quiff' ? 13 * Math.exp(-(((u - 0.3) / 0.45) ** 2)) : hs.shape === 'pomp' ? 11 : hs.shape === 'faux' ? (Math.abs(u) < 0.34 ? 12 - tip * 5 : -4) : 1;
      const top = crown - spike - lift, mid = 60, dy = (mid - y) / (mid - top);
      const edge = y < mid ? R * Math.sqrt(Math.max(0, 1 - Math.max(0, dy) ** (hs.shape === 'flat' ? 9 : hs.shape === 'pomp' ? 3.2 : hs.tex === 'straight' ? 2.3 : 2))) + bump(Math.atan2(dx, mid - y) * 20) * 0.7 : R + bump(y) * 0.8 - (y > sideEnd - 10 && hs.sides > 1 ? (y - sideEnd + 10) * 0.25 : 0);
      if (a > edge || y < top - 4) return null;
      const n: [number, number] = [u * 0.85, y < mid ? -Math.max(0, dy) * 0.62 : 0.05];
      if (hs.kind === 'thin') return a > half(y) - 3 && y > TOP + 12 && y < sideEnd ? n : null;
      // alın çizgisi
      const cut = ['bangs', 'messy', 'spiky', 'wispy', 'bowl'].includes(hs.fringe);
      const deep = TOP + 3 + fringeDepth(hs.fringe, u, cut ? lock : 0) * 5 - (cut && hs.fringe !== 'bowl' ? tip * 5 : 0) + (hs.tex === 'curly' ? bump(x) * 1.2 : 0);
      if (y < deep) return n;
      if (hs.sides === 0) return null;
      const inner = half(y) - (hs.sides > 1 ? 4 + (y > 84 ? (y - 84) * 0.1 : 0) : 2.5) + (hs.tex === 'straight' ? 0 : bump(y) * 0.4);
      return a > inner && y < sideEnd - (hs.sides > 1 ? tip * 3 : (a - inner) * 1.2) ? n : null;
    }, 3);
    texture(front);
    if (hs.kind === 'thin' && hs.comb) decal(head, hair, (x, y) => y < TOP + 13 && y > TOP + 1 && (Math.floor(y * G) + (x > C + 8 ? 1 : 0)) % 2 === 0, 0);
    if (hs.line && !lidded) for (let i = 0; i < 4; i++) D(13 - (i >> 1), crown * G + 2 + i, 1, 1, blend(skin, hair, 0.12), 2);
  }

  function headwear() {
    const c = who.hatColor, r = R + 2;
    const dome = (top: number, bottom: number, color = c, w = r) => paint(color, [C - w, top, C + w, bottom], (x, y) => {
      const u = (x - C) / w, v = (bottom + 4 - y) / (bottom + 4 - top);
      return y <= bottom && Math.abs(u) <= 1 && Math.abs(u) ** 2.4 + v ** 2.4 <= 1 ? [u * 0.9, -v * 0.75] : null;
    }, 3);
    const brim = (y: number, w: number, h: number, color = c, lift = 0) => paint(color, [C - w, y - h - lift, C + w, y + h], (x, yy) => {
      const u = (x - C) / w, v = (yy - y + u * u * lift) / h;
      return u * u + v * v <= 1 ? [u * 0.4, v * 0.8] : null;
    }, 3);
    const band = (y: number, h: number, color: string, w = r) => paint(color, [C - w, y, C + w, y + h], (x, yy) => { const u = (x - C) / w; return yy >= y && yy < y + h && Math.abs(u) <= 1 ? [u * 0.9, 0] : null; });
    switch (who.hat) {
      case 'cap': { const d = dome(14, 46); decal(d, c, (x) => Math.abs(Math.abs(x - C) - 18) < 1.2, -1); paint(c, [C - r - 2, 40, C + r + 2, 56], (x, y) => { const u = (x - C) / (r + 1), v = (y - 47) / 7; return y > 43 && u * u + v * v <= 1 ? [u * 0.3, v * 0.9] : null; }, 3); oval(C, 31, 8, 7, WHITE); break; }
      case 'backcap': { const d = dome(14, 44); decal(d, c, (x, y) => ((x - C) / 14) ** 2 + ((y - 46) / 10) ** 2 < 1.5 && ((x - C) / 14) ** 2 + ((y - 46) / 10) ** 2 > 1, -1); decal(d, hair, (x, y) => ((x - C) / 14) ** 2 + ((y - 46) / 10) ** 2 < 1); band(43, 5, c); break; }
      case 'beanie': { const d = dome(10, 40); decal(d, c, (x) => (x + 1) % 12 < 4, -1); const b = band(37, 12, c); decal(b, c, (x) => (x + 1) % 6.4 < 3.2, 1); oval(C, 9, 9, 8, WHITE); break; }
      case 'straw': { dome(14, 40, '#e8c46c', r - 2); band(34, 7, '#c0402c', r - 1); const b = brim(44, 60, 7, '#e8c46c', 5); decal(b, '#e8c46c', (x, y) => (x + y * 2) % 12 < 4, -1); break; }
      case 'fedora': { const d = dome(12, 40, c, r - 3); decal(d, c, (x, y) => Math.abs(x - C) < 5 && y < 24, -1); band(33, 7, DARK, r - 2); brim(43, 50, 6, c, 4); break; }
      case 'cowboy': { const d = dome(10, 40, c, r - 5); decal(d, c, (x, y) => Math.abs(x - C) < 5 && y < 26, -1); band(35, 5, GOLD, r - 5); brim(42, 60, 7, c, 14); break; }
      case 'tophat': { paint(c, [C - 28, 2, C + 28, 40], (x, y) => { const w = 27 + Math.abs(y - 22) * 0.12, u = (x - C) / w; return y > 2 && y < 40 && Math.abs(u) <= 1 ? [u * 0.95, y < 6 ? -0.8 : 0] : null; }); band(31, 8, '#c0402c', 28); brim(43, 48, 6, c, 4); break; }
      case 'bucket': { dome(16, 38, c, r - 2); paint(c, [C - r - 12, 38, C + r + 12, 52], (x, y) => { const w = r - 2 + (y - 38) * 0.85, u = (x - C) / w; return y > 38 && y < 52 - u * u * 2 && Math.abs(u) <= 1 ? [u * 0.8, 0.2] : null; }, 3); D(11, 13, 18, 1, c, 3); break; }
      case 'beret': { oval(C + 5, 28, r + 8, 17, c, undefined, 4); band(39, 6, c, r - 1); D(21, 2, 1, 2, c, 1); break; }
      case 'scarf': {
        const id2 = paint(c, [C - 42, 18, C + 42, 128], (x, y) => {
          const u = (x - C) / 40, v = (y - 66) / 46;
          const shell = u * u + v * v <= 1 || y > 90 && Math.abs(x - C) < 27 + (y - 90) * 0.55;
          const hole = ((x - C) / (wide - 2.5)) ** 2 + ((y - 71) / (chin - 73)) ** 2 < 1;
          return shell && !hole ? [u * 0.85, Math.max(-0.75, Math.min(0.3, v * 0.7))] : null;
        }, 3);
        decal(id2, c, (x, y) => { const q = Math.hypot((x - C) / (wide - 2.5), (y - 71) / (chin - 73)); return q < 1.13 || Math.abs((q * 6) % 2 - 1) < 0.24 && y > 60; }, -1);
        decal(id2, c, (x, y) => y > 104 && Math.abs((x - y * 0.8 + 200) % 13) < 3.2, -1);
        break;
      }
      case 'turban': {
        const d = paint(c, [C - 40, 14, C + 40, 80], (x, y) => { const u = (x - C) / (wide + 6), v = (y - 56) / 40, face = y > TOP + 12 + Math.abs(u) ** 3 * 8 && Math.abs(x - C) < half(y) - 2; return u * u + (v < 0 ? v * v : v * v * 2.6) <= 1 && !face ? [u * 0.9, v * 0.8] : null; }, 3);
        decal(d, c, (x, y) => Math.abs((x - C) * 0.55 + y - 34) % 13 < 3.2 && x < C + 4 || Math.abs(-(x - C) * 0.55 + y - 34) % 13 < 3.2 && x >= C - 4, -1);
        oval(C, 40, 7, 6, c);
        break;
      }
      case 'bandana': { const d = dome(18, 46); decal(d, WHITE, (x, y) => { const gx = Math.floor(x * G), gy = Math.floor(y * G); return gy % 3 === 1 && (gx + (gy % 2) * 2) % 4 === 0; }); limb(C + r - 4, 48, 4, C + r + 8, 60, 6, c); limb(C + r - 3, 50, 4, C + r + 2, 72, 5, c); break; }
      case 'crown': { const y0 = crown - 2; band(y0 + 10, 9, GOLD, 26); for (const k of [-21, -7, 7, 21]) paint(GOLD, [C + k - 7, y0 - 6, C + k + 7, y0 + 11], (x, y) => (Math.abs(x - C - k) < (y - y0 + 6) * 0.45 && y < y0 + 11 && Math.abs(x - C) < 26 ? [(x - C) / 30, -0.3] : null)); for (const k of [-5, -1, 0, 4]) D(20 + k, (y0 + 13) * G, 1, 1, c, 3); break; }
      case 'headphones': { paint('#3a3448', [C - R - 7, crown - 7, C + R + 7, 62], (x, y) => { const u = (x - C) / (R + 6), v = (62 - y) / (62 - crown + 7), q = u * u + v * v, w = ((x - C) / (R + 0.5)) ** 2 + ((62 - y) / (62 - crown + 1)) ** 2; return v > 0 && q <= 1 && w > 1 ? [u * 0.8, -v * 0.6] : null; }); for (const d of [-1, 1]) { oval(C + d * (R + 3), 69, 8, 13, c); oval(C + d * (R + 6), 69, 5, 9, '#3a3448'); } break; }
      case 'flowers': { for (let k = -5; k <= 5; k++) { const x = C + k * R / 5.6, y = crown + 13 + (k / 5) ** 2 * 18, col = [c, '#f4b0c4', '#f4cc3c'][Math.abs(k) % 3]!; oval(x + 5, y + 3, 4, 3, '#3f9a58'); oval(x, y, 6, 6, col); D(x * G - 0.5, y * G - 0.5, 1, 1, col === '#f4cc3c' ? '#c06a2c' : '#f4cc3c', 3); } break; }
      case 'band': { paint(c, [C - R - 1, 20, C + R + 1, 60], (x, y) => { const u = (x - C) / (R + 1), m = 42 - (1 - u * u) * 8; return Math.abs(u) <= 1 && Math.abs(y - m) < 4.5 ? [u * 0.9, 0] : null; }, 3); break; }
      case 'cone': { const k = paint('#f08030', [C - 26, 0, C + 26, crown + 16], (x, y) => { const w = 3 + y * 0.42, u = (x - C) / w; return y < crown + 12 + (1 - u * u) * 4 && Math.abs(u) <= 1 ? [u * 0.9, -0.2] : null; }, 3); decal(k, WHITE, (_x, y) => y > crown * 0.55 && y < crown * 0.55 + 7); brim(crown + 14, 27, 5, '#f08030'); break; }
      case 'bunny': { for (const d of [-1, 1]) { limb(C + d * 14, crown + 10, 8, C + d * 19, 9, 7, WHITE); limb(C + d * 14, crown + 4, 3.4, C + d * 18, 13, 3, '#f4a0b4'); } break; }
      case 'horns': { for (const d of [-1, 1]) { limb(C + d * 20, crown + 12, 8, C + d * 29, crown - 4, 5, c); limb(C + d * 29, crown - 4, 5, C + d * 25, crown - 17, 2, c); } break; }
      case 'bow': { const y = crown + 1; for (const d of [-1, 1]) { const k = paint(c, [C - 24, y - 11, C + 24, y + 11], (x, yy) => { const a = (x - C) * d; return a > 1 && a < 22 && Math.abs(yy - y) < 4 + a * 0.32 ? [d * (a - 11) / 14, (yy - y) / 14] : null; }); decal(k, c, (x, yy) => Math.abs(yy - y) < 1.5 && Math.abs(x - C) < 13, -1); } oval(C, y, 5, 5, c); break; }
    }
  }
}

type Dot = (x: number, y: number, w: number, h: number, c: string, tone?: number) => void;

function features(who: Look, head: number, mood: BustMood, half: (y: number) => number, chin: number, D: Dot, M: Dot) {
  const { skin } = who, bc = who.beardColor ?? who.hairColor;
  const rosy = blend(skin, '#e84858', 0.3), lipBase = who.lips ?? blend(skin, '#b02c44', 0.42);
  // yanaklar ve deri ayrıntıları
  decal(head, blend(skin, '#f07060', 0.18), (x, y) => ((Math.abs(x - C) - 18) / 6) ** 2 + ((y - 80) / 4) ** 2 < 1);
  if (who.mark === 'blush') decal(head, rosy, (x, y) => ((Math.abs(x - C) - 18) / 8) ** 2 + ((y - 79) / 5) ** 2 < 1, 1);
  if (who.mark === 'freckles' || who.mark === 'freckles2') {
    M(4, 24, 1, 1, skin, 0); M(6, 24, 1, 1, skin, 0);
    if (who.mark === 'freckles2') { M(5, 25, 1, 1, skin, 0); M(3, 25, 1, 1, skin, 0); M(7, 25, 1, 1, skin, 0); M(4, 26, 1, 1, skin, 1); M(5, 15, 1, 1, skin, 0); }
  }
  if (who.mark === 'mole') D(25, 25, 1, 1, DARK, 1);
  if (who.mark === 'dimples') M(5, 27, 1, 1, skin, 0);
  if (who.mark === 'wrinkles') { M(0, 15, 4, 1, skin, 1); M(4, 25, 1, 1, skin, 0); M(5, 26, 1, 1, skin, 0); M(7, 21, 1, 1, skin, 0); }
  if (who.mark === 'eyebags') M(3, 23, 3, 1, skin, 1);

  // sakal: yüz kenarını izler, ağız çevresi açık kalır
  const patch = (x: number, y: number) => { const a = Math.abs(x - C); return y > 78 + (1 - Math.min(1, a / 26)) * 9 - (a > 19 ? (a - 19) * 2.4 : 0) || a > half(y) - 5 && y > 66; };
  const hole = (x: number, y: number) => Math.abs(x - C) < 10 && y > 85 && y < 95;
  const stache = (x: number, y: number, w: number) => { const a = Math.abs(x - C); return a < w && y > 81 + a * 0.16 && y < 87 + a * 0.12; };
  const grow = (keep: (x: number, y: number) => boolean, to = chin, over = 0) => {
    const id = paint(bc, [C - 38, 60, C + 38, to], (x, y) => {
      const w = (y > chin ? half(chin - 6) * (1 - (y - chin) / (to - chin + 8)) + 4 : half(y)) + over;
      return Math.abs(x - C) <= w && keep(x, y) ? [(x - C) / w * 0.8, y > chin - 8 ? 0.4 : 0] : null;
    });
    decal(id, bc, (x, y) => (x * 1.4 + Math.abs(x - C) * 0.5 + y * 0.15 + 200) % 9 < 3, -1);
  };
  switch (who.beard) {
    case 'stubble': decal(head, blend(skin, bc, 0.24), (x, y) => patch(x, y) || stache(x, y, 14)); break;
    case 'short': decal(head, blend(skin, bc, 0.72), (x, y) => (patch(x, y) && !hole(x, y)) || stache(x, y, 14)); break;
    case 'full': grow((x, y) => (patch(x, y) && !hole(x, y)) || stache(x, y, 16), chin + 5, 1.5); break;
    case 'long': grow((x, y) => (patch(x, y) && !hole(x, y)) || stache(x, y, 16), chin + 24, 1.5); break;
    case 'strap': grow((x, y) => (y > chin - 7 + Math.abs(x - C) * 0.05 || Math.abs(x - C) > half(y) - 4) && y > 64); break;
    case 'burns': grow((x, y) => Math.abs(x - C) > half(y) - 7 && y > 60 && y < 84); break;
    case 'goatee': grow((x, y) => Math.abs(x - C) < 9 && y > chin - 6, chin + 9); break;
    case 'chin': grow((x, y) => Math.abs(x - C) < 8 && y > chin - 7, chin); break;
    case 'vandyke': grow((x, y) => Math.abs(x - C) < 8 && y > chin - 6 || stache(x, y, 13), chin + 8); break;
    case 'moustache': grow((x, y) => stache(x, y, 12)); break;
    case 'thickstache': grow((x, y) => stache(x, y - 2, 16) || stache(x, y, 14)); break;
    case 'handlebar': grow((x, y) => stache(x, y, 14)); M(4, 26, 2, 1, bc, 2); M(5, 25, 1, 1, bc, 2); break;
  }

  // burun
  const N = (x: number, y: number, w: number, h: number, tone: number) => D(x, y, w, h, skin, tone);
  switch (who.nose) {
    case 'small': N(19, 24, 1, 1, 4); N(19, 25, 2, 1, 1); break;
    case 'straight': N(20, 22, 1, 3, 1); N(19, 22, 1, 3, 4); N(19, 25, 2, 1, 0); break;
    case 'hooked': N(20, 21, 1, 1, 0); N(21, 22, 1, 2, 1); N(19, 21, 1, 3, 4); N(20, 25, 2, 1, 0); N(18, 24, 1, 1, 0); break;
    case 'wide': N(19, 23, 1, 1, 4); M(2, 24, 1, 1, skin, 0); N(18, 25, 4, 1, 0); break;
    case 'snub': N(19, 23, 2, 1, 4); N(19, 24, 1, 1, 0); N(21, 24, 1, 1, 0); N(20, 24, 1, 1, 3); break;
    case 'long': N(20, 21, 1, 4, 1); N(19, 21, 1, 5, 4); M(1, 25, 1, 1, skin, 0); N(19, 26, 2, 1, 0); break;
    case 'round': N(19, 23, 2, 2, 3); N(19, 23, 1, 1, 4); N(21, 23, 1, 2, 1); N(18, 24, 1, 1, 1); N(19, 25, 2, 1, 0); break;
    case 'pointed': N(20, 21, 1, 3, 1); N(19, 22, 1, 2, 4); N(20, 24, 2, 1, 1); N(20, 25, 1, 1, 0); break;
    case 'button': N(19, 24, 2, 1, 4); N(19, 25, 2, 1, 0); break;
    case 'clown': oval(C, 75, 9, 8.5, '#e03038'); D(18, 22, 1, 1, '#ffffff', 2); break;
    case 'pig': M(0, 23, 3, 3, '#f090a0', 2); M(0, 23, 3, 1, '#f090a0', 4); M(1, 24, 1, 1, INK, 1); break;
  }

  // ağız
  const lip = (y: number, w: number, tone = 2) => M(0, y, w, 1, lipBase, tone), line = (y: number, w: number) => M(0, y, w, 1, INK, 1);
  if (mood === 'happy') { line(27, 4); M(0, 28, 3, 1, WHITE, 2); M(0, 29, 2, 1, '#b83448', 2); }
  else if (mood === 'shock') { line(27, 1); M(0, 28, 2, 2, INK, 0); }
  else {
    switch (who.mouth) {
      case 'smile': line(28, 2); M(2, 27, 1, 1, INK, 1); lip(29, 1); break;
      case 'flat': line(28, 2); lip(29, 1); break;
      case 'full': lip(27, 2, 1); line(28, 3); lip(29, 2, 3); break;
      case 'thin': line(28, 3); break;
      case 'grin': line(27, 3); M(0, 28, 3, 1, WHITE, 2); M(3, 26, 1, 1, INK, 1); lip(29, 2, 1); break;
      case 'smirk': D(18, 28, 3, 1, INK, 1); D(21, 27, 1, 1, INK, 1); D(22, 26, 1, 1, INK, 1); D(19, 29, 2, 1, lipBase, 2); break;
      case 'tiny': line(28, 1); break;
      case 'serious': line(27, 2); M(2, 28, 1, 1, INK, 1); break;
      case 'wide': line(28, 3); M(3, 27, 1, 1, INK, 1); lip(29, 2); break;
      case 'tongue': line(27, 3); M(0, 28, 2, 1, INK, 0); D(20, 28, 2, 3, '#f07088', 3); D(21, 28, 1, 2, '#f07088', 1); break;
      case 'gap': line(27, 4); M(0, 28, 3, 1, WHITE, 2); D(20, 28, 1, 1, INK, 0); lip(29, 2, 1); break;
    }
    if (who.lips && who.mouth !== 'tongue' && who.mouth !== 'gap') { if (who.mouth !== 'grin' && who.mouth !== 'serious') lip(27, 1, 1); lip(who.mouth === 'serious' ? 28 : 29, who.mouth === 'tiny' ? 1 : 2, 3); }
  }
  if (who.mark === 'lipmole') D(23, 26, 1, 1, DARK, 1);

  // gözler
  const y0 = 20, [up, low] = EYES[who.eyes], small = up.length === 3, from = small ? 3 : 2;
  const shade = { none: '', liner: DARK, blue: '#4c8cd8', purple: '#8c50b8', gold: '#e0b040', rose: '#ec7496' }[who.makeup];
  if (shade && who.makeup !== 'liner') M(2, y0 - 2, 5, 2, shade, 2);
  if (mood === 'happy') { M(2, y0 + 1, 1, 1, DARK, 1); M(3, y0, 2, 1, DARK, 1); M(5, y0 + 1, 1, 1, DARK, 1); }
  else {
    const iris = small ? [1] : who.eyes === 'cross' ? [0, 1] : [1, 2];
    up.forEach((a, i) => {
      const top = mood === 'shock' ? Math.min(a, i % 3 ? -1 : 0) : a, h = low[i]! - top + 1, seen = iris.includes(i);
      M(from + i, y0 + top, 1, h, seen ? who.eyeColor : '#ffffff', 2);
      if (seen) { M(from + i, y0 + top, 1, 1, h > 2 ? DARK : who.eyeColor, 0); if (h > 2) M(from + i, y0 + low[i]!, 1, 1, who.eyeColor, 3); }
      M(from + i, y0 + top - 1, 1, 1, DARK, 1);
    });
    // ışık iki gözde de aynı yandan gelir
    const rows = low[iris[0]!]! - up[iris[0]!]!;
    if (!small && rows > 1) { D(20 + from + iris[0]!, y0 + up[iris[0]!]!, 1, 1, '#ffffff', 2); D(19 - from - iris[1]!, y0 + up[iris[0]!]!, 1, 1, '#ffffff', 2); }
    const end = from + up.length, tip = y0 + up.at(-1)!;
    if (who.makeup === 'liner') { M(end, tip - 1, 1, 1, DARK, 1); M(end + 1, tip - 2, 1, 1, DARK, 1); M(3, y0 + 3, 2, 1, DARK, 2); }
    if (who.eyes === 'lashes') { M(end, tip - 1, 1, 1, DARK, 1); M(end + 1, tip - 2, 1, 1, DARK, 1); M(end - 1, tip - 2, 1, 1, DARK, 1); }
    if (who.eyes === 'upturned') M(end, tip - 1, 1, 1, DARK, 1);
    if (who.eyes === 'downturned') M(end, tip, 1, 1, DARK, 1);
    if (who.eyes === 'hooded' || who.eyes === 'sleepy') M(from, y0 - 1, 4, 1, skin, who.eyes === 'hooded' ? 0 : 1);
  }
  // kaşlar
  if (who.brows !== 'none') {
    const [rows, thick] = BROWS[who.brows], by = 17 - (mood === 'shock' ? 1 : 0) - (who.eyes === 'big' || who.eyes === 'cross' ? 1 : 0);
    const c = who.brows === 'thin' ? blend(skin, who.hairColor, 0.55) : who.hairColor;
    rows.forEach((o, i) => o < 9 && M(2 + i, by + o, 1, thick, c, 1));
    if (who.brows === 'uni') M(0, by, 2, 1, c, 1);
  }
  if (who.mark === 'scar') { const c = blend(skin, '#d04858', 0.55); D(25, 16, 1, 2, c, 3); D(26, 23, 1, 2, c, 3); D(27, 25, 1, 1, c, 3); }
}

function clothes(who: Look, id: number, neck: number, D: Dot, M: Dot) {
  const { outfit, shirt, accent, skin, pants } = who, n = Math.round(neck * G);
  const lapel = (c: string, tone = 3) => { for (let i = 0; i < 6; i++) M(Math.max(1, n - i), 34 + i, 2, 1, c, tone); };
  const inside = (c: string, w: number) => decal(id, c, (x, y) => Math.abs(x - C) < Math.max(w, neck + 4 - (y - 106) * 0.7));
  const vee = (c: string, depth: number) => decal(id, c, (x, y) => Math.abs(x - C) < neck + 1 - (y - 106) * (neck / depth));
  const points = (c: string) => { for (let i = 0; i < 3; i++) M(Math.max(0, n - i - 1), 34 + i, 2, 1, c, i === 2 ? 1 : 3); };
  const rib = (c: string) => M(n - 1, 34, 2, 1, c, 1);
  switch (outfit) {
    case 'tee': case 'longsleeve': rib(shirt); M(0, 35, n - 1, 1, shirt, 1); break;
    case 'striped': decal(id, accent, (_x, y) => Math.floor(y * G) % 3 === 0 && y > 110); break;
    case 'shirt': points(shirt); D(20, 37, 1, 3, shirt, 1); D(20, 37, 1, 1, WHITE, 3); D(20, 39, 1, 1, WHITE, 3); break;
    case 'plaid': decal(id, accent, (x, y) => Math.floor(x * G) % 4 === 0 || Math.floor(y * G) % 3 === 0); points(shirt); break;
    case 'polo': points(accent); D(20, 37, 1, 2, shirt, 1); break;
    case 'sweater': rib(accent); decal(id, accent, (x, y) => { const gx = Math.floor(x * G), gy = Math.floor(y * G); return gy === 36 || (gy === 38 && gx % 2 === 0); }); break;
    case 'turtleneck': column(C, 97, 112, () => neck + 3, shirt); M(0, 32, n + 1, 1, shirt, 1); break;
    case 'hoodie': for (const d of [-1, 1]) limb(C + d * (neck + 10), 104, 6, C + d * 5, 118, 5, shirt); M(2, 37, 1, 3, WHITE, 3); break;
    case 'cardigan': inside(accent, 8); lapel(shirt, 1); break;
    case 'jacket': inside(accent, 11); lapel(shirt, 3); break;
    case 'leather': inside(accent, 6); for (const d of [-1, 1]) paint(shirt, [C - 30, 104, C + 30, 124], (x, y) => { const a = (x - C) * d; return a > neck - (y - 106) * 0.5 && a < neck + 12 - Math.abs(y - 113) * 0.6 && y > 105 && y < 122 ? [-0.4 * d, -0.5] : null; }); M(7, 38, 2, 1, '#c8c8d4', 3); break;
    case 'denim': inside(accent, 9); points(shirt); lapel(shirt, 1); M(7, 37, 3, 1, shirt, 0); M(8, 38, 1, 1, GOLD, 3); break;
    case 'suit': vee(WHITE, 22); for (const d of [-1, 1]) limb(C + d * (neck + 2), 107, 3.6, C + d * 4, 127, 2.6, shirt); D(19, 34, 2, 1, accent, 1); D(19, 35, 2, 5, accent, 2); break;
    case 'vest': decal(id, accent, (x) => Math.abs(x - C) > neck + 14); vee(accent, 16); D(20, 39, 1, 1, GOLD, 3); points(accent); break;
    case 'overalls': decal(id, accent, () => true); decal(id, pants, (x, y) => Math.abs(Math.abs(x - C) - neck - 8) < 4.5 || y > 121 && Math.abs(x - C) < neck + 12); M(n + 2, 38, 1, 1, GOLD, 3); break;
    case 'apron': decal(id, accent, () => true); decal(id, shirt, (x, y) => Math.abs(Math.abs(x - C) - neck - 3) < 2.6 || y > 118 && Math.abs(x - C) < neck + 6); break;
    case 'dress': vee(skin, 14); decal(id, skin, (x) => Math.abs(x - C) > neck + 24); break;
    case 'blouse': vee(skin, 12); for (let i = 0; i < 3; i++) M(Math.max(0, n - i), 34 + i, 1, 1, accent, i % 2 ? 2 : 4); break;
    case 'jersey': rib(accent); decal(id, accent, (x) => Math.abs(Math.abs(x - C) - neck - 16) < 3); D(18, 36, 3, 1, accent, 3); D(20, 37, 1, 3, accent, 3); break;
    case 'coat': inside(accent, 6); for (const d of [-1, 1]) limb(C + d * (neck + 7), 106, 6, C + d * 8, 121, 5, shirt); D(18, 39, 1, 1, GOLD, 3); break;
  }
}

function neckwear(who: Look, D: Dot, M: Dot) {
  const c = who.neckColor;
  const arc = (color: string, deep: number, gap = 1) => { for (let i = -5; i < 5; i += gap) D(20 + i, 33 + deep * (1 - ((i + 0.5) / 5.5) ** 2), 1, 1, color, i < 0 ? 4 : 3); };
  switch (who.neck) {
    case 'necklace': arc(GOLD, 2); break;
    case 'chain': arc(GOLD, 3); arc(GOLD, 4); break;
    case 'pearls': arc('#fff8f0', 2.4, 2); break;
    case 'pendant': arc(GOLD, 3); D(19, 37, 2, 2, c, 3); D(20, 38, 1, 1, c, 1); break;
    case 'choker': column(C, 101, 106, () => 14, c); break;
    case 'bowtie': for (const s of [-1, 1]) paint(c, [C - 16, 104, C + 16, 120], (x, y) => { const a = (x - C) * s; return a > 1 && a < 15 && Math.abs(y - 112) < 2.5 + a * 0.35 ? [s * 0.3, (y - 112) / 9] : null; }); M(0, 34, 1, 2, c, 1); break;
    case 'tie': M(0, 34, 1, 1, c, 1); D(19, 35, 2, 5, c, 2); D(18, 38, 4, 2, c, 2); D(20, 35, 1, 5, c, 1); break;
    case 'scarf': { const s = paint(c, [C - 34, 98, C + 34, 116], (x, y) => { const u = (x - C) / 30, v = (y - 107) / 8.5; return u * u + v * v <= 1 ? [u * 0.8, v * 0.8] : null; }, 3); const t = limb(C + 12, 112, 7, C + 15, 128, 8, c); for (const k of [s, t]) decal(k, c, (x, y) => (Math.floor(x * G) + Math.floor(y * G)) % 4 === 0, -1); break; }
  }
}

function eyewear(who: Look, D: Dot, M: Dot) {
  const c = who.glassColor, kind = who.glasses;
  if (kind === 'none') return;
  const box = (dx: number, y: number, w: number, h: number, round: number, tone = 2) => {
    M(dx + round, y, w - round * 2, 1, c, tone); M(dx + round, y + h - 1, w - round * 2, 1, c, tone - 1);
    M(dx, y + round, 1, h - round * 2, c, tone); M(dx + w - 1, y + round, 1, h - round * 2, c, tone);
    if (round > 1) { M(dx + 1, y + 1, 1, 1, c, tone); M(dx + w - 2, y + 1, 1, 1, c, tone); M(dx + 1, y + h - 2, 1, 1, c, tone); M(dx + w - 2, y + h - 2, 1, 1, c, tone); }
  };
  const bridge = (y: number) => { M(0, y, 1, 1, c, 2); M(7, y, 2, 1, c, 1); };
  const glare = (y: number) => { D(14, y, 1, 1, '#ffffff', 3); D(15, y - 1, 1, 1, '#ffffff', 3); D(23, y, 1, 1, '#ffffff', 3); D(24, y - 1, 1, 1, '#ffffff', 3); };
  switch (kind) {
    case 'round': box(1, 18, 6, 6, 1); bridge(20); break;
    case 'square': box(1, 18, 6, 6, 0); bridge(20); break;
    case 'thick': box(1, 18, 6, 6, 0); M(1, 17, 6, 1, c, 2); M(7, 18, 1, 5, c, 1); bridge(20); bridge(19); break;
    case 'thin': box(1, 18, 6, 6, 1, 4); M(0, 20, 1, 1, c, 4); break;
    case 'cat': box(1, 18, 6, 6, 1); M(5, 17, 2, 1, c, 2); M(7, 16, 1, 2, c, 3); bridge(20); break;
    case 'half': M(1, 18, 6, 1, c, 2); M(1, 19, 1, 1, c, 2); M(6, 19, 1, 1, c, 2); bridge(19); break;
    case 'big': box(1, 16, 8, 9, 2); M(0, 20, 1, 1, c, 2); break;
    case 'monocle': D(21, 18, 5, 1, c, 3); D(21, 24, 5, 1, c, 1); D(20, 19, 1, 5, c, 2); D(26, 19, 1, 5, c, 2); for (let i = 0; i < 8; i += 2) D(27, 24 + i, 1, 1, c, 3); break;
    case 'sun': M(1, 18, 6, 5, '#2a2440', 1); M(2, 23, 4, 1, '#2a2440', 1); M(1, 18, 6, 1, c, 2); bridge(19); glare(21); break;
    case 'aviator': M(1, 18, 7, 4, '#4a3a50', 1); M(2, 22, 5, 1, '#4a3a50', 1); M(3, 23, 3, 1, '#4a3a50', 1); M(1, 17, 7, 1, c, 3); bridge(18); glare(20); break;
    case 'heart': M(1, 18, 2, 1, c, 3); M(4, 18, 2, 1, c, 3); M(1, 19, 6, 2, c, 2); M(2, 21, 4, 1, c, 2); M(3, 22, 2, 1, c, 1); bridge(19); glare(20); break;
    case 'groucho': oval(C, 73, 9, 11, '#f0a888'); D(18, 21, 1, 2, '#f0a888', 4); box(1, 18, 6, 6, 1, 1); M(0, 20, 1, 1, DARK, 1); M(1, 15, 6, 2, DARK, 1); M(0, 26, 4, 1, DARK, 2); M(0, 27, 5, 1, DARK, 1); break;
  }
}

function held(who: Look, D: Dot) {
  switch (who.prop) {
    case 'cane': limb(110, 128, 3.4, 110, 100, 3.4, '#8a5230'); limb(110, 100, 3.4, 100, 98, 3.6, '#8a5230'); break;
    case 'coffee': D(30, 31, 7, 1, '#6a4028', 1); D(31, 32, 5, 8, '#f4f0f4', 2); D(31, 32, 1, 8, '#f4f0f4', 4); D(31, 34, 5, 3, '#8a5a34', 2); D(32, 28, 1, 1, WHITE, 2); D(34, 27, 1, 2, WHITE, 2); break;
    case 'phone': D(31, 29, 6, 11, '#2c2a38', 2); D(32, 30, 4, 9, '#7cd0f4', 3); D(32, 31, 1, 3, '#7cd0f4', 4); break;
    case 'book': D(29, 31, 8, 9, who.accent, 2); D(29, 31, 1, 9, who.accent, 0); D(37, 32, 1, 8, '#f4f0e0', 3); D(31, 34, 4, 1, GOLD, 3); D(31, 36, 4, 1, GOLD, 3); break;
    case 'cat': { const c = '#e8944c'; oval(106, 112, 15, 13, c); for (const s of [-1, 1]) paint(c, [88, 88, 124, 108], (x, y) => (Math.abs(x - 106 - s * 9.5) < (y - 90) * 0.45 && y < 108 ? [s * 0.3, -0.3] : null)); D(30, 34, 1, 2, DARK, 0); D(35, 34, 1, 2, DARK, 0); D(32, 36, 2, 1, '#e06a78', 3); D(28, 36, 1, 1, WHITE, 3); D(37, 36, 1, 1, WHITE, 3); D(32, 31, 1, 1, c, 0); D(34, 31, 1, 1, c, 0); break; }
    case 'flower': D(33, 33, 1, 7, '#3f9a58', 2); D(34, 36, 2, 1, '#3f9a58', 3); for (const [x, y] of [[106, 92], [98, 99], [114, 99], [101, 108], [111, 108]] as const) oval(x, y, 6, 6, '#ec5c84'); oval(106, 100, 5, 5, '#f4cc3c'); break;
    case 'ball': { const b = oval(108, 114, 14, 14, '#f4f0f4'); decal(b, DARK, (x, y) => (x - 108) ** 2 + (y - 114) ** 2 < 22 || [0, 1, 2, 3, 4].some((k) => (x - 108 - Math.sin(k * 1.257) * 13) ** 2 + (y - 114 + Math.cos(k * 1.257) * 13) ** 2 < 20)); break; }
  }
}

const made = new Map<string, HTMLCanvasElement>();
/** Karakterin 40×40 piksellik yüz portresi. */
export function bust(who: Look, mood: BustMood = 'idle'): HTMLCanvasElement {
  const key = `${keyOf(who)}|${mood}`;
  let sprite = made.get(key);
  if (!sprite) {
    if (made.size > 200) made.clear();
    made.set(key, (sprite = build(who, mood)));
  }
  return sprite;
}

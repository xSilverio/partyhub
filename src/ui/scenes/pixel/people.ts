// Küçük karakterler: çiftlik oyunlarındaki gibi iri piksel, büyük baş, kısa gövde. 32×44'lük ızgaraya elle basılır,
// iki kat büyütülür; kontur ve ton geçişleri paint.ts'ten gelir. Yüzün ayrıntılı hali bust.ts'tedir.
import { codeFrom, lookOf, type HairStyle, type Look } from '../../../avatar';
import { hash, g } from './kit';
import { begin, finish, type Put } from './paint';

export type { Look } from '../../../avatar';
export type Mood = 'idle' | 'happy' | 'shock' | 'point';

const GW = 32, GH = 44, CX = 16, GROUND = 41;
const DARK = '#2a1424';

/** Yüzün satır satır yarı genişliği; yukarıdan çeneye. */
const FACES: Record<Look['face'], number[]> = {
  oval: [5, 6, 6, 6, 6, 6, 6, 6, 6, 5, 5, 3],
  round: [5, 6, 7, 7, 7, 7, 7, 7, 7, 6, 5, 4],
  square: [6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 5],
  heart: [6, 7, 7, 7, 7, 6, 6, 6, 5, 5, 4, 2],
  long: [4, 5, 5, 6, 6, 6, 6, 5, 5, 5, 5, 4, 3],
  diamond: [4, 5, 6, 6, 7, 7, 7, 6, 5, 5, 4, 2],
  pointed: [5, 6, 6, 6, 6, 6, 6, 5, 5, 4, 3, 2],
  full: [6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 6, 5],
};
/** Saçın alında indiği satır; `u`: soldan sağa -1..1. */
export function fringeDepth(f: HairStyle['fringe'], u: number, c: number): number {
  switch (f) {
    case 'bangs': return 4 + (c & 1) * 0.6;
    case 'bowl': return 4;
    case 'side': return u < -0.35 ? 1 + (-0.35 - u) * 4 : 1.2 + (u + 0.35) * 2.4;
    case 'sideR': return fringeDepth('side', -u, c);
    case 'middle': return 0.6 + Math.abs(u) * 4.2;
    case 'swept': return 3.6 - (u + 1) * 1.3;
    case 'messy': return [3, 1.6, 4, 2.4, 3.4, 1.4, 3.8, 2, 3][Math.abs(c) % 9]!;
    case 'spiky': return 1 + (Math.abs(c) % 3) * 0.9;
    case 'slick': return 0.8 + Math.abs(u) * 0.6;
    case 'wispy': return Math.abs(u) > 0.55 ? 4.4 : 1 + (Math.abs(c) % 4 === 1 ? 2 : 0);
    case 'high': return Math.abs(u) > 0.6 ? 0.2 : 0.7;
    case 'crop': return 2 + (c & 1) * 0.7;
    case 'comma': return u < -0.3 ? 0.8 + (-0.3 - u) * 3 : 1 + Math.sin(((u + 0.3) / 1.3) * Math.PI) * 3.2;
    case 'curtain': return Math.abs(u) < 0.12 ? 0.4 : 2 + Math.abs(u) * 2.4;
    case 'emo': return 1.2 + (u + 1) * 2.3;
    case 'peak': return Math.abs(u) < 0.22 ? 1.4 : Math.abs(u) < 0.8 ? -0.7 : 0.8;
    default: return 0;
  }
}
const SIDE_ROWS = [2, 6, 10, 15];
const BACK_ROWS = [0, 11, 14, 19, 25];

function build(who: Look, mood: Mood, look: number, step: boolean): HTMLCanvasElement {
  begin(GW * 2, GH * 2);
  const { skin, pants, shirt, accent, hairColor: hair } = who;
  const b = who.body;
  const leg = b.leg + who.height, torso = b.torso + (who.height > 1 ? 1 : who.height < -1 ? -1 : 0);
  const hipY = GROUND + 1 - leg, top = hipY - torso;
  const face = FACES[who.face], t = top - face.length + 2;
  const H = Math.max(...face) + 1;
  const covered = who.hat === 'scarf' || who.hat === 'turban';
  const hs = who.hair;

  return finish((put: Put) => {
    /** Ortaya göre: dx = 0 orta çizginin hemen sağı. */
    const P = (dx: number, y: number, w: number, h: number, c: string, tone = 2) => put(CX + dx, y, w, h, c, tone);
    /** İki yana aynalı. */
    const M = (dx: number, y: number, w: number, h: number, c: string, tone = 2) => { put(CX + dx, y, w, h, c, tone); put(CX - dx - w, y, w, h, c, tone); };
    /** Ortalanmış satır; soldan ışık, sağdan gölge. */
    const row = (half: number, y: number, c: string, tone = 2) => { P(-half, y, half * 2, 1, c, tone); P(-half, y, 1, 1, c, Math.min(4, tone + 1)); P(half - 1, y, 1, 1, c, Math.max(0, tone - 1)); };
    const halfAt = (y: number) => { const k = (y - top) / Math.max(1, torso - 1); return y === top ? b.shoulder - 1 : k < 0.5 ? Math.round(b.shoulder + (b.waist - b.shoulder) * k * 2) : Math.round(b.waist + (b.hip - b.waist) * (k - 0.5) * 2); };
    /** Saç rengi: röfle varsa tutam tutam. */
    const lock = (c: number) => (who.streak && ((c % 4) + 4) % 4 === 1 ? who.streak : hair);
    const tex = (c: number, y: number, base = 2) =>
      hs.tex === 'curly' ? (hash(c * 3 + y * 17, 5) > 0.62 ? 3 : hash(c + y * 9, 7) > 0.66 ? 1 : base)
      : hs.tex === 'wavy' ? ((c + Math.round(Math.sin(y * 0.9) * 1.4) + 40) % 4 === 0 ? 1 : base)
      : hs.tex === 'rows' ? ((c + 40) % 3 === 0 ? 0 : 3)
      : hs.tex === 'dreads' ? ((c + 40) % 3 === 0 ? 0 : (y % 3 === 0 ? 1 : base))
      : (c + 40) % 4 === 0 ? 1 : base;

    // sırt çantası ve gitar gövdenin arkasında
    if (who.prop === 'backpack') { M(b.shoulder - 1, top, 3, torso - 1, accent, 1); M(b.shoulder + 1, top + 1, 1, torso - 3, accent, 2); }
    if (who.prop === 'guitar') { for (let i = 0; i < 11; i++) P(5 + Math.floor(i * 0.7), top + 3 - i, 2, 1, '#6a3a22', 1); P(12, top - 9, 3, 3, '#4a2a1c', 2); }

    // arkaya dökülen saç
    if (!covered && hs.back) {
      const end = t + BACK_ROWS[hs.back]!, wide = H + (hs.tex === 'curly' ? 1 : 0) + (hs.top > 2 ? 1 : 0);
      for (let y = t + 1; y <= end; y++) {
        const w = wide - (y > end - 2 ? 1 : 0) + (hs.tex === 'curly' ? Math.round(hash(y, 3)) : hs.tex === 'wavy' ? (y >> 1) & 1 : 0);
        for (let c = -w; c < w; c++) if (hs.tex !== 'dreads' || (c + 40) % 3 || y < t + 10) P(c, y, 1, 1, lock(c), y > end - 3 ? 1 : tex(c, y, 1));
      }
    }
    if (!covered && hs.tie) tieBack(hs, t, H, P, M, lock, tex);

    // bacaklar
    const cloth = GROUND - 1;
    const drop = who.outfit === 'dress' || who.outfit === 'coat';
    for (const s of [-1, 1]) {
      const lift = step && s > 0 ? 2 : 0;
      const x = s < 0 ? -b.hip : 0, w = b.hip;
      const bare = who.bottom === 'shorts' || who.bottom === 'skirt' || who.outfit === 'dress';
      P(x, hipY, w, leg - 1 - lift, bare ? skin : pants, 2);
      if (who.bottom === 'shorts' && who.outfit !== 'dress') P(x, hipY, w, Math.max(3, Math.round(leg * 0.5)), pants, 2);
      P(s < 0 ? x : w - 1, hipY + 1, 1, leg - 2 - lift, bare ? skin : pants, s < 0 ? 3 : 1);
      if (!bare && who.bottom === 'jeans') { P(s < 0 ? x + 1 : 1, cloth - 2 - lift, w - 2, 1, pants, 3); P(s < 0 ? x + 1 : 1, hipY + 3, w - 2, 1, pants, 3); }
      if (!bare && who.bottom === 'joggers') { P(s < 0 ? x : w - 1, hipY, 1, leg - 3 - lift, '#f4f0f4', 2); P(x, cloth - 2 - lift, w, 1, pants, 0); }
      if (!bare && who.bottom === 'wide') P(s < 0 ? x - 1 : x, cloth - 3 - lift, w + 1, 3, pants, 2);
      const sy = GROUND - 1 - lift, sc = who.shoeColor, sx = s < 0 ? x - 1 : x, sw = w + 1;
      if (who.shoes === 'highboots') { P(x, sy - 3, w, 4, sc, 2); P(x, sy - 3, w, 1, sc, 3); }
      if (who.shoes === 'boots') P(x, sy - 1, w, 2, sc, 2);
      if (who.shoes === 'sandals') { P(sx, sy + 1, sw, 1, sc, 1); P(x, sy, w, 1, skin, 2); P(x + 1, sy, 1, 1, sc, 2); } else {
        P(sx, sy, sw, 2, sc, 2); P(sx, sy, sw - 1, 1, sc, 3);
        P(sx, sy + 1, sw, 1, who.shoes === 'sneakers' ? '#f4f0f4' : sc, who.shoes === 'sneakers' ? 2 : 0);
        if (who.shoes === 'heels') P(s < 0 ? sx + 1 : x + w - 1, sy + 1, 1, 1, skin, 0);
      }
    }
    P(-1, hipY + 2, 2, leg - 3, who.bottom === 'shorts' && leg > 5 ? skin : who.outfit === 'dress' ? skin : pants, 0);
    if (who.bottom === 'skirt' || who.bottom === 'longskirt' || drop) {
      const c = drop ? shirt : pants, end = who.outfit === 'coat' ? hipY + 3 : who.bottom === 'longskirt' && !drop ? cloth - 2 : hipY + Math.max(2, Math.round(leg * 0.45));
      for (let y = hipY - 1; y <= end; y++) {
        const w = b.hip + (who.outfit === 'coat' ? 0 : Math.min(2, Math.round((y - hipY + 1) * 0.5)));
        row(w, y, c);
        for (let k = -w + 2; k < w; k += 3) if (y > hipY) P(k, y, 1, 1, c, 1);
        if (who.outfit === 'coat') P(-1, y, 1, 1, c, 0);
      }
      P(-b.hip, end, b.hip * 2, 1, c, drop && who.outfit === 'dress' ? 3 : 1);
    }

    // gövde ve üst giysi
    for (let y = top; y < hipY; y++) row(halfAt(y), y, shirt);
    dress(who, top, hipY, halfAt, P, M, row);

    // kollar
    const sleeve = who.outfit === 'vest' || who.outfit === 'overalls' || who.outfit === 'apron' ? accent : who.outfit === 'suit' || who.outfit === 'coat' ? shirt : who.outfit === 'tank' ? skin : shirt;
    const short = ['tee', 'striped', 'polo', 'jersey', 'dress', 'blouse', 'apron'].includes(who.outfit);
    for (const s of [-1, 1]) {
      const pointing = mood === 'point' && s === look;
      if (pointing) {
        const x = s < 0 ? -b.shoulder - 6 : b.shoulder - 1;
        P(x, top + 1, 7, b.arm + 1, short ? skin : sleeve, 2); P(x, top + 1 + b.arm, 7, 1, short ? skin : sleeve, 1);
        if (short) P(s < 0 ? x + 4 : x, top + 1, 3, b.arm + 1, sleeve, 2);
        P(s < 0 ? x - 2 : x + 7, top + 1, 2, 2, skin, 3); P(s < 0 ? x - 3 : x + 9, top + 1, 1, 1, skin, 2);
        continue;
      }
      const raise = mood === 'shock' ? 2 : 0, len = torso + 1 - raise;
      for (let k = 0; k < len; k++) {
        const y = top + 1 + k, off = Math.max(b.shoulder - 1, Math.min(b.waist, halfAt(Math.min(hipY - 1, y))) - 1);
        const hand = k >= len - 2, c = hand || (short && k > 2) ? skin : sleeve;
        const x = s < 0 ? -off - b.arm - 1 : off;
        P(x, y, b.arm + 1, 1, c, k === 0 ? 3 : 2);
        P(s < 0 ? x + b.arm : x, y, 1, 1, c, 0);
        if (s > 0) P(x + b.arm, y, 1, 1, c, 1);
        if (!hand && who.outfit === 'jersey' && k === 2) P(x, y, b.arm + 1, 1, accent, 2);
      }
    }

    // boyun aksesuarı
    const nc = who.neckColor;
    if (who.neck === 'scarf') { P(-b.shoulder + 1, top, b.shoulder * 2 - 2, 2, nc, 2); P(-b.shoulder + 1, top + 1, b.shoulder * 2 - 2, 1, nc, 1); P(2, top + 2, 2, 4, nc, 2); P(2, top + 5, 2, 1, nc, 3); }
    if (who.neck === 'tie') { P(-1, top + 1, 2, 5, nc, 2); P(0, top + 1, 1, 5, nc, 1); }
    if (who.neck === 'bowtie') { M(1, top + 1, 1, 2, nc, 2); P(-1, top + 1, 2, 1, nc, 1); }
    if (who.neck === 'necklace' || who.neck === 'pendant' || who.neck === 'chain') { M(2, top + 1, 1, 1, '#f4c83c', 3); M(0, top + 2, 2, who.neck === 'chain' ? 2 : 1, '#f4c83c', 2); if (who.neck === 'pendant') P(-1, top + 3, 2, 2, nc, 3); }
    if (who.neck === 'pearls') for (const k of [-3, -1, 1, 3]) P(k > 0 ? k - 1 : k, top + (Math.abs(k) > 1 ? 1 : 2), 1, 1, '#fff8f0', 3);
    if (who.neck === 'choker') M(0, top, 3, 1, nc, 1);

    // baş
    M(face[6]!, t + 6, 1, 3, skin, 1); M(face[6]!, t + 6, 1, 1, skin, 2);
    face.forEach((w, i) => { P(-w, t + i, w * 2, 1, skin, 2); P(w - 1, t + i, 1, 1, skin, 1); if (i > 2 && i < 9) P(-w, t + i, 1, 1, skin, 3); });
    const chin = t + face.length - 1;
    P(-face.at(-1)!, chin, face.at(-1)! * 2, 1, skin, 1);
    faceOn(who, t, mood, look, P, M);
    const ear = face[6]!;
    if (!covered && who.earring !== 'none') {
      const at = (x: number) => {
        const c = who.earring === 'pearl' ? '#fff8f0' : '#f4c83c';
        P(x, t + 9, 1, who.earring === 'drop' ? 3 : who.earring === 'hoop' ? 2 : 1, c, 3);
        if (who.earring === 'multi') P(x, t + 7, 1, 1, c, 3);
      };
      at(ear); if (who.earring !== 'single') at(-ear - 1);
    }

    // ön saç
    if (!covered) hairFront(who, face, t, H, P, M, lock, tex);
    if (who.glasses !== 'none') glassesOn(who, t, look, P, M);
    if (who.hat !== 'none') hatOn(who, t, H, P, M, row, chin);
    prop(who, top, hipY, b.shoulder + b.arm, P);
    if (mood === 'shock') { P(H + 1, t - 1, 1, 3, '#8cdcf8', 3); P(H + 1, t + 1, 2, 2, '#8cdcf8', 2); }
  }, (x, y) => {
    const u = (x + 0.5 - CX) / (b.hip + 5), v = (y - GROUND) / 2.2;
    return u * u + v * v < 1 && y >= GROUND ? [26, 28, 74] : undefined;
  });
}

type At = (dx: number, y: number, w: number, h: number, c: string, tone?: number) => void;
type Lock = (c: number) => string;
type Tex = (c: number, y: number, base?: number) => number;

function faceOn(who: Look, t: number, mood: Mood, look: number, P: At, M: At) {
  const { skin } = who, y = t + 6, brow = who.hairColor;
  // makyaj
  const lid = { none: '', liner: DARK, blue: '#4c8cd8', purple: '#8c50b8', gold: '#e0b040', rose: '#ec7496' }[who.makeup];
  if (lid) M(2, y - 1, 3, 1, lid, 2);
  if (mood === 'happy') { M(2, y, 2, 1, DARK, 1); M(1, y + 1, 1, 1, DARK, 1); M(4, y + 1, 1, 1, DARK, 1); }
  else {
    const slim = who.eyes === 'narrow' || who.eyes === 'sleepy' || who.eyes === 'small', tall = who.eyes === 'big' || who.eyes === 'round' || who.eyes === 'cross' || mood === 'shock';
    for (const s of [-1, 1]) {
      const inner = s < 0 ? -3 : 2, outer = s < 0 ? -4 : 3;
      const gaze = look === 0 ? inner : look > 0 ? Math.max(inner, outer) : Math.min(inner, outer), white = gaze === inner ? outer : inner;
      if (!slim) { P(gaze, y, 1, 1, who.eyeColor, 0); P(white, y, 1, 1, '#ffffff', 2); }
      P(gaze, y + 1, 1, 1, who.eyeColor, slim ? 0 : 2); P(white, y + 1, 1, 1, '#ffffff', slim ? 1 : 2);
      if (tall) { P(gaze, y - 1, 1, 1, who.eyeColor, 0); P(white, y - 1, 1, 1, '#ffffff', 2); }
      const lashY = tall ? y - 2 : slim ? y : y - 1;
      if (who.eyes !== 'small') P(Math.min(inner, outer), lashY, 2, 1, DARK, 1);
      if (who.eyes === 'lashes' || who.eyes === 'upturned') P(s < 0 ? outer - 1 : outer + 1, y - 1, 1, 1, DARK, 1);
      if (who.eyes === 'downturned') P(s < 0 ? outer - 1 : outer + 1, y + 1, 1, 1, DARK, 1);
    }
  }
  if (who.brows !== 'none') {
    const by = t + (mood === 'shock' ? 2 : 3), wide = who.brows === 'thick' || who.brows === 'bushy' ? 4 : who.brows === 'short' ? 2 : 3;
    const tone = who.brows === 'thin' ? 2 : 0;
    if (who.brows === 'angry') { M(1, by + 1, 2, 1, brow, tone); M(3, by, 2, 1, brow, tone); }
    else if (who.brows === 'raised' || who.brows === 'arched') { M(2, by, 2, 1, brow, tone); M(4, by + 1, 1, 1, brow, tone); }
    else M(who.brows === 'uni' ? 0 : 1 + (wide < 4 ? 1 : 0), by, who.brows === 'uni' ? 5 : wide, 1, brow, tone);
    if (who.brows === 'bushy') M(2, by + 1, 2, 1, brow, 1);
  }
  // burun, yanak, ağız
  const ny = t + 8;
  if (who.nose === 'clown') { P(-1, ny - 1, 2, 2, '#e03038', 2); P(-1, ny - 1, 1, 1, '#e03038', 4); }
  else if (who.nose === 'pig') { M(0, ny - 1, 2, 2, '#f090a0', 3); M(0, ny, 1, 1, '#a04058', 1); }
  else if (who.nose === 'wide' || who.nose === 'round') P(-2, ny, 4, 1, skin, 1); else P(-1, ny, 2, 1, skin, 1);
  if (who.nose === 'long' || who.nose === 'hooked' || who.nose === 'straight') P(0, ny - 1, 1, 1, skin, 1);
  M(4, ny, 2, 1, '#f07a70', 3);
  if (who.mark === 'blush') M(3, ny, 3, 2, '#f0706c', 3);
  if (who.mark === 'freckles' || who.mark === 'freckles2') { M(3, ny, 1, 1, skin, 0); M(5, ny, 1, 1, skin, 0); if (who.mark === 'freckles2') { M(4, ny + 1, 1, 1, skin, 0); P(-1, ny - 1, 1, 1, skin, 0); } }
  if (who.mark === 'mole') P(4, ny + 1, 1, 1, DARK, 1);
  if (who.mark === 'lipmole') P(2, ny + 1, 1, 1, DARK, 1);
  if (who.mark === 'scar') { P(4, ny - 3, 1, 1, '#d87870', 3); P(4, ny + 1, 1, 1, '#d87870', 3); }
  if (who.mark === 'eyebags' || who.mark === 'wrinkles') M(2, y + 2, 2, 1, skin, 1);
  const my = t + 10, lips = who.lips ?? '#8c2c3c';
  // sakal
  const bc = who.beardColor ?? who.hairColor, f = FACES[who.face], end = t + f.length - 1;
  const fill = (from: number, tone: number, gap = 0) => { for (let r = from; r <= end; r++) { const w = f[r - t]!; for (let c = gap; c < w; c++) M(c, r, 1, 1, bc, (c + r) % 3 ? tone : tone - 1); } };
  switch (who.beard) {
    case 'stubble': for (let r = t + 9; r <= end; r++) for (let c = r === t + 9 ? 3 : 0; c < f[r - t]!; c++) if ((c + r) % 2) M(c, r, 1, 1, skin, 1); break;
    case 'short': fill(end - 1, 2); M(f[8]! - 1, t + 8, 1, 3, bc, 1); break;
    case 'full': case 'long': fill(t + 9, 2); M(f[7]! - 1, t + 7, 1, 2, bc, 1); M(0, end + 1, 4, 1, bc, 1);
      if (who.beard === 'long') { M(0, end + 1, 5, 2, bc, 2); M(0, end + 3, 4, 2, bc, 2); M(0, end + 5, 2, 1, bc, 1); } break;
    case 'strap': fill(end, 1); M(f[8]! - 1, t + 7, 1, 4, bc, 1); break;
    case 'burns': M(f[8]! - 1, t + 6, 1, 4, bc, 1); break;
    case 'goatee': case 'chin': M(0, end, 2, 1, bc, 2); if (who.beard === 'goatee') M(0, end + 1, 1, 1, bc, 1); break;
    case 'vandyke': M(0, end, 2, 2, bc, 2); break;
  }
  if (['moustache', 'thickstache', 'handlebar', 'vandyke', 'full', 'long', 'short'].includes(who.beard)) {
    M(0, t + 9, who.beard === 'moustache' ? 2 : 3, 1, bc, 1);
    if (who.beard === 'thickstache') M(0, t + 10, 3, 1, bc, 2);
    if (who.beard === 'handlebar') { M(3, t + 9, 1, 1, bc, 1); M(4, t + 8, 1, 1, bc, 1); }
    if (who.beard === 'thickstache') return;
  }
  if (mood === 'happy') { M(0, my, 2, 1, '#ffffff', 2); M(2, my - 1, 1, 1, lips, 0); }
  else if (mood === 'shock') P(-1, my - 1, 2, 2, '#5a1424', 1);
  else if (who.mouth === 'tongue') { M(0, my, 2, 1, lips, 0); P(0, my, 2, 3, '#f07088', 3); }
  else if (who.mouth === 'gap') { M(0, my, 2, 1, '#ffffff', 2); P(0, my, 1, 1, DARK, 0); M(2, my, 1, 1, lips, 0); }
  else if (who.mouth === 'grin') { M(0, my, 2, 1, '#ffffff', 2); M(2, my, 1, 1, lips, 0); }
  else if (who.mouth === 'smirk') { P(-1, my, 3, 1, lips, 1); P(2, my - 1, 1, 1, lips, 1); }
  else if (who.mouth === 'wide' || who.mouth === 'smile') { M(0, my, who.mouth === 'wide' ? 3 : 2, 1, lips, 1); if (who.mouth === 'smile') M(2, my - 1, 1, 1, lips, 1); }
  else M(0, my, who.mouth === 'tiny' ? 1 : 2, 1, lips, who.mouth === 'full' ? 2 : 1);
}

/** Bağlanan saçın başın arkasında kalan parçası. */
function tieBack(hs: HairStyle, t: number, H: number, P: At, M: At, lock: Lock, tex: Tex) {
  const blob = (x: number, y: number, w: number, h: number, both = false) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if ((j === 0 || j === h - 1) && (i === 0 || i === w - 1)) continue;
      (both ? M : P)(x + i, y + j, 1, 1, lock(i + j), i === 1 && j < h / 2 ? 3 : j === h - 1 ? 1 : tex(i, j + y));
    }
  };
  switch (hs.tie) {
    case 'pony': blob(H - 1, t + 2, 4, 13); break;
    case 'sidepony': blob(H - 1, t + 8, 3, 11); break;
    case 'highpony': blob(-2, t - 5, 5, 4); blob(H - 3, t - 3, 5, 5); blob(H - 1, t, 4, 12); break;
    case 'topbun': blob(-3, t - 6, 6, 5); break;
    case 'messybun': blob(-4, t - 6, 8, 5); P(-5, t - 5, 1, 1, lock(0), 1); P(4, t - 6, 1, 1, lock(0), 1); break;
    case 'lowbun': blob(H - 1, t + 7, 4, 5); break;
    case 'twinbuns': blob(2, t - 5, 5, 5, true); break;
    case 'twintails': blob(H - 1, t + 3, 4, 13, true); break;
  }
}

function hairFront(who: Look, face: number[], t: number, H: number, P: At, M: At, lock: Lock, tex: Tex) {
  const hs = who.hair, hair = who.hairColor;
  if (hs.kind === 'bald') return P(-3, t + 1, 3, 1, who.skin, 4);
  const thin = hs.kind === 'thin', buzz = hs.kind === 'buzz' || hs.kind === 'shadow', hawk = hs.tie === 'mohawk';
  const rise = hs.kind === 'shadow' ? 0 : buzz ? 1 : 2 + (hs.top > 2 ? 1 : 0), shaved = hs.sides === 0;
  for (let c = -H; c < H; c++) {
    const u = (c + 0.5) / H, e = Math.abs(u), edge = Math.abs(c + 0.5) > (face[3] ?? 6) - 0.5;
    const arch = Math.round((1 - Math.sqrt(Math.max(0, 1 - e * e))) * 5);
    let from = t - rise + arch, to = t + Math.round(fringeDepth(hs.fringe, u, c));
    if (hs.fringe === 'spiky') from -= [2, 0, 1][((c % 3) + 3) % 3]!;
    if (hs.fringe === 'messy' && hs.tex !== 'curly' && (c + 40) % 4 === 0) from -= 1;
    if (hs.tex === 'curly') from -= Math.round(hash(c, 11));
    if (hs.shape === 'flat') from = t - rise - 1 + (e > 0.9 ? 1 : 0);
    if (hs.shape === 'pomp') from -= e < 0.8 ? 2 : 1;
    if (hs.shape === 'quiff') from -= Math.round(3 * Math.exp(-(((u - 0.3) / 0.45) ** 2)));
    if (hs.shape === 'faux') from += e < 0.32 ? -3 : 1;
    if (thin && hs.comb && e < 0.7) { P(c, t + 1 + (c > 0 ? 1 : 0), 1, 1, hair, 1); if (c & 1) P(c, t, 1, 1, hair, 2); }
    if (thin && e < 0.7) continue;
    if (hawk && Math.abs(c + 0.5) < 2) { from = t - 6; to = t + 1; }
    else if (hawk) { from = t - 1 + arch; to = t + 1; }
    if (edge && hs.fade !== 3) to = Math.max(to, t + SIDE_ROWS[hs.sides]! - (Math.abs(c + 0.5) > H - 1 ? 1 : 0));
    const inner = hs.sides > 1 && Math.abs(c + 0.5) > (face[8] ?? 6) - 0.5;
    if (inner) to = Math.max(to, t + SIDE_ROWS[hs.sides]! - 2);
    for (let y = from; y <= to; y++) {
      const flat = buzz || (hawk && Math.abs(c + 0.5) > 2) || (shaved && edge);
      const shine = !flat && y === t + (rise > 2 ? -1 : 0) && c < 3 && c > -H + 1;
      const tone = hs.tex === 'waves' ? ((y + (Math.abs(c + 0.5) >> 1)) % 2 ? 0 : 3) : flat ? ((c + y) % 2 ? 1 : 2) : shine ? 4 : y === from ? 3 : y === to ? 1 : u > 0.75 ? 1 : tex(c, y);
      P(c, y, 1, 1, flat ? hair : lock(c), tone);
    }
  }
  if (hs.line) P(-H + 2, t, 1, 2, who.skin, 1);
  if (hs.tie === 'pony' || hs.tie === 'sidepony' || hs.tie === 'twintails') { P(H - 1, t + (hs.tie === 'sidepony' ? 8 : 3), 2, 1, who.accent, 3); if (hs.tie === 'twintails') P(-H - 1, t + 3, 2, 1, who.accent, 3); }
  if (hs.tie === 'halfup') P(-2, t - 4, 4, 2, hair, 3);
  const braid = (x: number) => { for (let y = 0; y < 11; y++) { P(x, t + 9 + y, 3, 1, hair, y % 3 === 0 ? 0 : y % 3 === 1 ? 3 : 2); } P(x, t + 20, 3, 1, who.accent, 3); P(x + 1, t + 21, 1, 1, hair, 1); };
  if (hs.tie === 'braid') braid(H - 3);
  if (hs.tie === 'twinbraids') { braid(H - 2); braid(-H - 1); }
}

function dress(who: Look, top: number, hipY: number, halfAt: (y: number) => number, P: At, M: At, row: (h: number, y: number, c: string, tone?: number) => void) {
  const { outfit, shirt, accent, skin, pants } = who, W = '#f4f0f4', mid = Math.round((top + hipY) / 2);
  const each = (from: number, to: number, f: (y: number) => void) => { for (let y = from; y < to; y++) f(y); };
  const v = (d: number, c = skin) => { for (let i = 0; i < d; i++) M(0, top + i, Math.max(1, d - i - (d > 2 ? 1 : 0)), 1, c, i ? 1 : 2); };
  /** Önü açık giysi: ortada `under` görünür. */
  const open = (under: string, w: number) => { each(top, hipY, (y) => { M(0, y, w, 1, under, 2); M(w, y, 1, 1, shirt, 0); }); };
  const buttons = (c: string) => each(top + 2, hipY, (y) => (y - top) % 2 === 0 && P(-1, y, 1, 1, c, 3));
  const belt = () => { row(halfAt(hipY - 1), hipY - 1, '#5a3424', 1); P(-1, hipY - 1, 2, 1, '#f4c83c', 3); };
  switch (outfit) {
    case 'tee': v(1); break;
    case 'striped': each(top + 1, hipY, (y) => (y - top) % 2 === 0 && row(halfAt(y), y, accent)); v(1); break;
    case 'longsleeve': v(1); P(-halfAt(hipY - 1), hipY - 1, halfAt(hipY - 1) * 2, 1, shirt, 1); break;
    case 'shirt': v(2); buttons(W); M(1, top, 2, 1, shirt, 4); belt(); break;
    case 'plaid': each(top, hipY, (y) => { const w = halfAt(y); for (let c = -w; c < w; c++) if ((c + 30) % 3 === 0 || (y - top) % 3 === 2) P(c, y, 1, 1, accent, (c + 30) % 3 === 0 && (y - top) % 3 === 2 ? 1 : 2); }); v(2); buttons(W); break;
    case 'polo': v(2); M(1, top, 2, 1, accent, 2); P(-1, top + 2, 1, 1, W, 3); break;
    case 'sweater': each(mid - 1, mid + 2, (y) => row(halfAt(y), y, accent, y === mid ? 3 : 2)); each(mid, mid + 1, (y) => { const w = halfAt(y); for (let c = -w; c < w; c += 2) P(c, y, 1, 1, shirt, 2); }); P(-2, top, 4, 1, shirt, 1); row(halfAt(hipY - 1), hipY - 1, shirt, 1); break;
    case 'turtleneck': P(-3, top - 0, 6, 1, shirt, 3); P(-3, top + 1, 6, 1, shirt, 1); row(halfAt(hipY - 1), hipY - 1, shirt, 1); break;
    case 'hoodie': P(-4, top, 8, 1, shirt, 3); P(-3, top + 1, 6, 1, shirt, 0); M(1, top + 2, 1, 2, W, 2); M(0, hipY - 3, 3, 2, shirt, 1); row(halfAt(hipY - 1), hipY - 1, shirt, 1); break;
    case 'cardigan': open(accent, 2); buttons('#f4c83c'); break;
    case 'jacket': open(accent, 2); P(-1, top, 2, 1, skin, 1); M(3, mid + 1, 1, 1, shirt, 0); break;
    case 'leather': open(accent, 1); M(1, top, 3, 2, shirt, 4); M(1, top + 1, 1, 2, shirt, 0); belt(); break;
    case 'denim': open(accent, 2); M(2, top, 2, 1, shirt, 4); M(3, mid - 1, 2, 1, shirt, 0); M(3, mid, 1, 1, '#f4c83c', 3); break;
    case 'suit': v(3, W); each(top + 1, mid + 1, (y) => P(-1, y, 2, 1, accent, y === top + 1 ? 1 : 2)); M(3, top + 1, 1, 2, shirt, 4); P(-1, mid + 2, 1, 1, W, 1); break;
    case 'vest': each(top, hipY, (y) => { const w = halfAt(y); M(Math.max(2, w - 1), y, 1, 1, accent, 2); }); v(2, accent); buttons('#f4c83c'); break;
    case 'overalls': each(top, hipY, (y) => row(halfAt(y), y, accent)); each(mid - 1, hipY, (y) => row(Math.min(halfAt(y), 4), y, pants)); M(2, top, 2, mid - top, pants, 2); M(2, mid - 1, 1, 1, '#f4c83c', 3); M(0, mid + 1, 2, 1, pants, 0); break;
    case 'apron': each(top, hipY, (y) => row(halfAt(y), y, accent)); each(mid - 2, hipY, (y) => row(Math.min(halfAt(y), 4), y, shirt)); M(2, top, 1, mid - top, shirt, 1); P(-1, mid, 2, 2, '#f4c83c', 3); break;
    case 'dress': v(2); row(halfAt(mid + 1), mid + 1, accent, 2); break;
    case 'blouse': v(2); M(1, top + 1, 1, 2, accent, 3); M(2, top, 2, 1, accent, 3); row(halfAt(hipY - 1), hipY - 1, shirt, 3); break;
    case 'tank': each(top, top + 2, (y) => M(halfAt(y) - 1, y, 1, 1, skin, 2)); v(2); break;
    case 'jersey': v(1, accent); M(halfAt(mid) - 1, top + 1, 1, hipY - top - 1, accent, 2); P(-1, mid - 1, 2, 3, accent, 3); break;
    case 'coat': v(2, accent); M(2, top, 2, 2, shirt, 4); buttons('#f4c83c'); P(1, top + 2, 1, hipY - top - 2, shirt, 0); break;
  }
}

function glassesOn(who: Look, t: number, look: number, P: At, M: At) {
  const c = who.glassColor, y = t + 5;
  const dark = who.glasses === 'sun' || who.glasses === 'aviator' || who.glasses === 'heart';
  if (who.glasses === 'monocle') { P(1, y, 4, 1, c, 3); P(1, y + 3, 4, 1, c, 2); P(1, y, 1, 4, c, 2); P(4, y, 1, 4, c, 2); P(5, y + 4, 1, 3, c, 2); return; }
  if (who.glasses === 'groucho') { M(1, y, 4, 1, DARK, 1); M(1, y + 3, 4, 1, DARK, 1); M(4, y + 1, 1, 2, DARK, 1); M(1, y - 2, 4, 1, DARK, 1); P(-1, y + 1, 2, 3, '#f0a888', 3); M(0, y + 4, 3, 1, DARK, 1); return; }
  if (dark) {
    const lens = who.glasses === 'heart' ? c : '#2a2440';
    M(1, y, 4, 3, lens, 1); M(2, y, 1, 1, lens, 4);
    M(1, y, 4, 1, c, who.glasses === 'heart' ? 3 : 2); if (who.glasses === 'aviator') M(2, y + 3, 2, 1, lens, 1);
  } else {
    const thick = who.glasses === 'thick' || who.glasses === 'big';
    M(1, y, 4, 1, c, 1);
    if (who.glasses !== 'half') { M(who.glasses === 'round' ? 2 : 1, y + 3, who.glasses === 'round' ? 2 : 4, 1, c, 1); if (who.glasses !== 'thin') { M(4, y + 1, 1, 2, c, 1); if (thick) M(1, y + 1, 1, 2, c, 1); } }
    if (who.glasses === 'cat') M(5, y - 1, 1, 1, c, 2);
  }
  P(-1, y + 1, 2, 1, c, 1); M(5, y + 1, 1, 1, c, 1);
  void look;
}

function hatOn(who: Look, t: number, H: number, P: At, M: At, row: (h: number, y: number, c: string, tone?: number) => void, chin: number) {
  const c = who.hatColor, A = '#f4f0f4';
  const dome = (from: number, to: number, w = H) => { for (let y = from; y <= to; y++) row(y === from ? w - 3 : y === from + 1 ? w - 1 : w, y, c); P(-w + 3, from + 1, 3, 1, c, 4); };
  switch (who.hat) {
    case 'cap': dome(t - 4, t + 1); row(H + 1, t + 2, c, 1); P(-H - 1, t + 2, H * 2 + 2, 1, c, 3); row(H, t + 3, c, 0); P(-2, t - 2, 4, 3, A, 3); break;
    case 'backcap': dome(t - 4, t + 1); P(-3, t, 6, 1, c, 0); P(-2, t + 1, 4, 1, who.hairColor, 2); break;
    case 'beanie': dome(t - 5, t); for (let k = -H; k < H; k++) P(k, t + 1, 1, 2, c, k % 2 ? 3 : 1); P(-2, t - 7, 4, 3, A, 3); break;
    case 'straw': dome(t - 4, t, H - 1); row(H - 1, t, '#c0402c', 2); for (const y of [t + 1, t + 2]) row(H + 4, y, '#e8c46c', y === t + 1 ? 3 : 1); for (let y = t - 4; y < t; y++) row(y === t - 4 ? H - 4 : H - 2, y, '#e8c46c', (y - t) % 2 ? 2 : 3); break;
    case 'fedora': dome(t - 5, t - 1, H - 1); P(-1, t - 5, 2, 2, c, 0); row(H - 1, t, DARK, 1); row(H + 2, t + 1, c, 2); row(H + 2, t + 2, c, 0); break;
    case 'cowboy': dome(t - 5, t - 1, H - 1); P(-1, t - 5, 2, 2, c, 0); row(H - 1, t, '#f4c83c', 2); row(H + 4, t + 1, c, 3); row(H + 2, t + 2, c, 0); M(H + 2, t - 1, 2, 2, c, 2); break;
    case 'tophat': for (let y = t - 9; y < t; y++) row(H - 2, y, c); row(H - 2, t - 1, '#c0402c', 2); row(H + 2, t, c, 3); row(H + 2, t + 1, c, 0); break;
    case 'bucket': dome(t - 4, t - 1, H - 1); row(H, t, c, 2); row(H + 1, t + 1, c, 3); row(H + 2, t + 2, c, 1); break;
    case 'beret': dome(t - 4, t - 1, H + 1); row(H, t, c, 1); P(0, t - 5, 1, 1, c, 1); P(H, t - 2, 2, 3, c, 2); break;
    case 'scarf': case 'turban': {
      dome(t - 3, t + 1); for (let y = t; y < t + 3; y++) P(-H + 1, y, H * 2 - 2, 1, c, y === t ? 3 : 2);
      const last = who.hat === 'scarf' ? chin + 1 : t + 7;
      for (let y = t + 2; y <= last; y++) { M(FACES[who.face][Math.min(y - t, 9)]! - 1, y, 3, 1, c, y % 3 ? 2 : 1); }
      if (who.hat === 'scarf') { row(H - 1, chin, c, 2); P(-H + 2, chin - 0, 3, 1, c, 3); row(H, chin + 1, c, 2); row(H - 1, chin + 2, c, 1); row(H - 2, chin + 3, c, 2); P(0, chin + 4, 4, 3, c, 1); }
      M(H - 3, t + 3, 1, 1, c, 0);
      if (who.hat === 'turban') { P(-2, t - 1, 4, 2, c, 4); P(-1, t, 2, 1, c, 0); }
      break;
    }
    case 'bandana': dome(t - 3, t + 1); for (let k = -H + 1; k < H - 1; k += 3) P(k, t, 1, 1, A, 3); P(H, t + 1, 3, 2, c, 2); P(H + 1, t + 3, 2, 3, c, 1); break;
    case 'crown': row(H - 2, t - 1, '#f4c83c', 2); row(H - 2, t - 2, '#f4c83c', 3); for (const k of [-5, -1, 3]) P(k, t - 5, 2, 3, '#f4c83c', 3); P(-1, t - 2, 2, 1, c, 2); break;
    case 'headphones': for (let k = -H; k < H; k++) { const y = Math.round((1 - Math.sqrt(Math.max(0, 1 - ((k + 0.5) / H) ** 2))) * 5); P(k, t - 3 + y, 1, 2, '#3a3448', 2); } M(H - 1, t + 4, 3, 5, c, 2); M(H + 1, t + 4, 1, 5, c, 1); break;
    case 'flowers': for (let k = -H; k < H; k += 3) { const y = t - 1 + Math.round(Math.abs(k + 1) / 5); P(k, y, 2, 2, [c, '#f4b0c4', '#f4cc3c'][Math.abs(k) % 3]!, 3); P(k + 2, y, 1, 1, '#3f9a58', 2); } break;
    case 'band': row(H, t, c, 2); row(H, t + 1, c, 1); break;
    case 'cone': for (let i = 0; i < 9; i++) row(1 + Math.floor(i / 2), t - 10 + i, i === 4 || i === 5 ? A : '#f08030', 2); row(H - 1, t - 1, '#f08030', 1); break;
    case 'bunny': M(1, t - 10, 3, 9, A, 3); M(2, t - 9, 1, 7, '#f4a0b4', 2); break;
    case 'horns': M(4, t - 4, 3, 3, c, 2); M(6, t - 7, 2, 4, c, 3); break;
    case 'bow': M(1, t - 4, 4, 4, c, 2); M(4, t - 5, 1, 6, c, 3); P(-1, t - 3, 2, 2, c, 0); break;
  }
}

function prop(who: Look, top: number, hipY: number, side: number, P: At) {
  const x = side, y = hipY - 1;
  switch (who.prop) {
    case 'cane': P(x + 1, y - 1, 1, GROUND - y + 2, '#8a5230', 2); P(x - 1, y - 2, 3, 1, '#8a5230', 3); break;
    case 'backpack': P(-3, top, 1, 5, who.accent, 1); P(2, top, 1, 5, who.accent, 1); break;
    case 'coffee': P(x - 1, y - 3, 4, 4, '#f4f0f4', 2); P(x - 1, y - 4, 4, 1, '#6a4028', 1); P(x - 1, y - 1, 4, 1, '#8a5a34', 2); break;
    case 'phone': P(x - 1, y - 3, 3, 5, '#2c2a38', 2); P(x, y - 2, 2, 3, '#7cd0f4', 3); break;
    case 'book': P(x - 2, y - 2, 5, 5, who.accent, 2); P(x + 2, y - 2, 1, 5, '#f4f0e0', 3); P(x - 1, y - 1, 2, 1, '#f4c83c', 3); break;
    case 'guitar': P(-x + 1, y - 2, 6, 4, '#c87838', 2); P(-x + 2, y - 3, 4, 6, '#c87838', 2); P(-x + 3, y - 1, 2, 2, '#4a2a1c', 1); P(-x + 1, y - 2, 1, 3, '#c87838', 3); break;
    case 'cat': P(x + 1, GROUND - 5, 5, 6, '#e8944c', 2); P(x + 1, GROUND - 8, 5, 4, '#e8944c', 3); P(x + 1, GROUND - 9, 1, 1, '#e8944c', 2); P(x + 5, GROUND - 9, 1, 1, '#e8944c', 2); P(x + 2, GROUND - 7, 1, 1, DARK, 0); P(x + 4, GROUND - 7, 1, 1, DARK, 0); P(x + 1, GROUND - 3, 5, 1, '#e8944c', 1); P(x + 6, GROUND - 4, 1, 4, '#e8944c', 1); break;
    case 'flower': P(x, y - 4, 1, 6, '#3f9a58', 2); P(x - 1, y - 7, 3, 3, '#ec5c84', 3); P(x, y - 6, 1, 1, '#f4cc3c', 4); break;
    case 'ball': P(x + 1, GROUND - 4, 5, 5, '#f4f0f4', 3); P(x + 3, GROUND - 2, 1, 1, DARK, 1); P(x + 1, GROUND - 4, 1, 1, DARK, 1); P(x + 5, GROUND, 1, 1, DARK, 1); break;
  }
}

const made = new Map<string, HTMLCanvasElement>();
const keys = new WeakMap<Look, string>();
export const keyOf = (who: Look) => {
  let id = keys.get(who);
  if (!id) keys.set(who, (id = JSON.stringify(who)));
  return id;
};

/** Karakterin hazır çizimi (64×88 piksel; ayaklar (32, 83)). */
export function portrait(who: Look, mood: Mood = 'idle', look = 0, step = false): HTMLCanvasElement {
  const key = `${keyOf(who)}|${mood}|${look}|${step}`;
  let sprite = made.get(key);
  if (!sprite) {
    // oluşturucuda her deneme ayrı bir çizimdir; bellek sınırsız büyümesin
    if (made.size > 200) made.clear();
    const small = build(who, mood, Math.sign(look), step);
    sprite = Object.assign(document.createElement('canvas'), { width: GW * 2, height: GH * 2 });
    const ctx = sprite.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, GW * 2, GH * 2);
    made.set(key, sprite);
  }
  return sprite;
}

/**
 * Karakteri ayakları (x, y) noktasında olacak şekilde çizer.
 * `look`: bakış yönü (-1, 0, 1); `step`: yürüme karesi; `mood: point` kolunu `look` yönüne uzatır.
 */
export function person(x: number, y: number, who: Look, mood: Mood = 'idle', look = 0, step = false) {
  g.drawImage(portrait(who, mood, look, step), Math.round(x) - CX * 2, Math.round(y) - GROUND * 2 - 1);
}

/** Açılış sahnelerinin oyuncuları. */
export const CAST: Look[] = [
  codeFrom({ body: 'İnce', height: 'Uzun', skin: '#ffc292', eyes: 'Uzun kirpikli', eyeColor: '#2f8a50', hair: 'Uzun dalgalı', hairColor: '#d4582c', mark: 'Çil', outfit: 'Hırka', shirt: '#3f9a58', accent: '#e8dcc0', bottom: 'Etek', pants: '#6c4a90', shoes: 'Çizme' }),
  codeFrom({ body: 'Kıvrımlı', skin: '#b8744c', face: 'Yuvarlak', eyes: 'İri', eyeColor: '#a86428', hair: 'Afro', hairColor: '#3a2820', outfit: 'Kapüşonlu', shirt: '#f09a2c', pants: '#3c5cac', bottom: 'Kot', shoes: 'Spor ayakkabı', earring: 'Halka' }),
  codeFrom({ body: 'Geniş omuzlu', height: 'Uzun', skin: '#f2b284', face: 'Köşeli', eyeColor: '#2484c0', hair: 'Dağınık kısa', hairColor: '#84482a', beard: 'Kirli sakal', outfit: 'Ceket', shirt: '#cc3850', accent: '#f4f0f4', pants: '#4a4870', hat: 'Kep', hatColor: '#cc3850' }),
  codeFrom({ body: 'İnce', height: 'Çok kısa', skin: '#fcc8a0', face: 'Dolgun', eyes: 'Yuvarlak', eyeColor: '#2484c0', hair: 'Diken diken', hairColor: '#f0c860', outfit: 'Askılı tulum', accent: '#48a0d8', pants: '#8a5a40', shoeColor: '#c84038' }),
  codeFrom({ body: 'Tombul', height: 'Kısa', skin: '#ffc292', face: 'Yuvarlak', eyeColor: '#8438a8', hair: 'Tepe topuzu', hairColor: '#a44cbc', outfit: 'Önlük', shirt: '#f4f0f4', accent: '#ec7496', pants: '#3c5cac', glasses: 'Yuvarlak', glassColor: '#566ab0' }),
  codeFrom({ body: 'Tıknaz', skin: '#f2b284', face: 'Köşeli', brows: 'Gür', hair: 'Tepesi açık', hairColor: '#d8d4e8', beard: 'Uzun sakal', outfit: 'Yelek', shirt: '#6c6878', accent: '#e8dcc0', pants: '#4a4870', prop: 'Baston' }),
].map((code) => lookOf(code)!);

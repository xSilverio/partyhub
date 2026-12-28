// Sahnelerin boyanmış nesneleri: vampir, el, damga ve yapboz parçaları. Karakterlerle aynı atölyede çizilir.
// Her biri bir kez üretilip saklanır ve (0,0) çapa noktasıyla basılır.
import { g } from './kit';
import { begin, column, dot, finish, limb, oval, paint, strand } from './paint';

const made = new Map<string, HTMLCanvasElement>();
/** `ox, oy`: tuvalde (0,0) çapasının yeri (sahne pikseli). */
function show(key: string, ox: number, oy: number, build: () => HTMLCanvasElement) {
  let sprite = made.get(key);
  if (!sprite) made.set(key, (sprite = build()));
  g.drawImage(sprite, -ox, -oy);
}

/** Köşe noktalarıyla verilen yüzey; yastık gibi ortadan kenara tonlanır. */
function slab(points: [number, number][], color: string, puff = 0.7, caster = 0) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  return paint(color, [left, top, right, bottom], (x, y) => {
    let inside = false;
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length]!;
      if ((a[1] <= y) !== (b[1] <= y) && x < a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) inside = !inside;
    });
    return inside ? [((x - left) / (right - left) * 2 - 1) * puff, ((y - top) / (bottom - top) * 2 - 1) * puff * 0.6] : null;
  }, caster);
}

// ---- vampir ----
/** `gape` ağız açıklığı 0..1, `sway` pelerin salınımı -1..1. */
export function vampire(gape: number, sway: number) {
  const open = Math.round(gape * 4) / 4, swing = Math.round(sway * 2);
  show(`v|${open}|${swing}`, 40, 40, () => {
    begin(160, 192);
    const P = (x: number, y: number): [number, number] => [80 + x * 2, 80 + y * 2];
    const S = (...p: [number, number][]) => p.map(([x, y]) => P(x, y));
    const skin = '#dcd0f4', hair = '#2a1e44', cape = '#3c1444', lining = '#c8243c';
    slab(S([-37 - swing, 47], [-24, 10], [-14, 4], [14, 4], [24, 10], [37 + swing, 47], [26, 41], [18, 50], [8, 43], [0, 51], [-8, 43], [-18, 50], [-26, 41]), cape, 0.85);
    for (const s of [-1, 1]) {
      slab(S([s * 7, 12], [s * 33, -24], [s * 28, 4], [s * 20, 22]), cape, 0.6);
      slab(S([s * 9, 11], [s * 29, -18], [s * 25, 3], [s * 18, 17]), lining, 0.7);
      for (const k of [20, 27]) strand(cape, ...P(s * 12, 20), ...P(s * k, 46), -1, s * 3);
    }
    slab(S([-11, 8], [11, 8], [7, 48], [-7, 48]), '#f4ecff', 0.5);
    slab(S([-13, 10], [-5, 12], [-3, 48], [-12, 46]), '#4c2460', 0.6);
    slab(S([13, 10], [5, 12], [3, 48], [12, 46]), '#4c2460', 0.6);
    for (const y of [28, 36, 43]) oval(...P(0, y), 3, 3, '#ffcc3c');
    slab(S([-7, 9], [7, 9], [3, 14], [5, 24], [0, 19], [-5, 24], [-3, 14]), lining, 0.8);
    oval(...P(0, 14), 6, 6, '#ffcc3c'); oval(...P(0, 14), 3, 3, '#e8243c');
    // sivri kulaklar ve yüz
    for (const s of [-1, 1]) { slab(S([s * 16, -13], [s * 27, -24], [s * 17, -2]), skin, 0.5); dot(...P(s * 20 - 1, -16), 3, 8, '#b898d8', 2); }
    paint(skin, [44, 16, 116, 112], (x, y) => {
      const v = (y - 62) / 44;
      if (v < -1 || v > 1) return null;
      const round = Math.sqrt(1 - v * v), w = 36 * (v < 0.1 ? round : round * 0.45 + 0.55 * (1 - Math.max(0, v - 0.1) * 0.85));
      const u = (x - 80) / w;
      return Math.abs(u) <= 1 ? [u * 0.7, v * 0.55 - 0.1] : null;
    }, 4);
    // geriye taranmış saç ve sivri perçem
    slab(S([-20, -8], [-21, -27], [-11, -36], [4, -38], [15, -35], [21, -25], [20, -8], [16, -21], [9, -27], [3, -24], [0, -15], [-4, -24], [-10, -27], [-16, -20]), hair, 0.85, 5);
    for (let i = -4; i <= 4; i++) strand(hair, ...P(0, -22), ...P(i * 4.6, -36 + Math.abs(i)), i % 2 ? -2 : 2, i * 2);
    for (const s of [-1, 1]) {
      // çatık kaş, çökük göz, parlayan iris
      limb(...P(s * 14, -20), 2.2, ...P(s * 3, -14), 3, hair);
      oval(...P(s * 8, -10), 10, 7, '#7c5ca0');
      oval(...P(s * 8, -10), 8, 5, '#ff2f48');
      dot(P(s * 8, -10)[0] - 2, P(0, -10)[1] - 5, 3, 10, '#ffd27c', 3);
      dot(P(s * 8, -10)[0] - 1, P(0, -10)[1] - 4, 1, 8, '#4a0618', 2);
      dot(P(s * 8, -10)[0] - 5, P(0, -10)[1] - 3, 3, 3, '#ffffff', 4);
      limb(...P(s * 12, -4), 1, ...P(s * 7, -2), 1, '#b898d8');
    }
    limb(...P(-1, -11), 1.5, ...P(-2.5, -3), 3.5, '#cfc0ec');
    // ağız, diş etleri, dişler ve dil
    const m = 2.5 + open * 10, w = 9 + open * 4;
    oval(...P(0, 5), w * 2 + 3, m * 2 + 3, '#8c3c70');
    oval(...P(0, 5), w * 2, m * 2, '#4a0820');
    if (open > 0.3) { oval(...P(0, 5 + m * 0.55), w * 1.2, m * 0.7, '#d9426a'); strand('#d9426a', ...P(0, 5 + m * 0.3), ...P(0, 5 + m), -3); }
    for (const x of [-3, 0, 3]) slab(S([x - 1.4, 5 - m], [x + 1.4, 5 - m], [x, 7 - m]), '#f8f0ff', 0.3);
    for (const s of [-1, 1]) {
      slab(S([s * 8.5, 5 - m * 0.85], [s * 4.5, 5 - m], [s * 6, 10 - m + open * 4]), '#ffffff', 0.6, 3);
      if (open > 0.4) slab(S([s * 6, 5 + m * 0.85], [s * 3, 5 + m], [s * 4.5, 1 + m]), '#f8f0ff', 0.5);
    }
    return finish();
  });
}

// ---- el ----
/** Kameraya bakan açık avuç; `folded[i]` parmağın kapanması (4: başparmak). `fog`: camda kalan iz. */
export function hand(folded: number[], fog = false) {
  const f = Array.from({ length: 5 }, (_, i) => Math.round((folded[i] ?? 0) * 2) / 2);
  show(`h|${f}|${fog}`, 48, 56, () => {
    begin(192, 240);
    const X = (x: number) => 96 + x * 2, Y = (y: number) => 112 + y * 2;
    const skin = fog ? '#d8e8ff' : '#ffc292';
    const fingers = [[-17, -18, 34, 6], [-5, -5, 44, 6.6], [8, 9, 46, 6.6], [20, 24, 37, 5.8]] as const;
    fingers.forEach(([x, tip, len, r], i) => {
      if (f[i]! >= 1) return;
      const reach = len * (1 - f[i]! * 0.6);
      limb(X(x), Y(2), r * 2 + 1, X(tip), Y(2 - reach), r * 1.8, skin);
      for (const k of [0.34, 0.66]) strand(skin, X(x + (tip - x) * k - r + 1), Y(2 - reach * k), X(x + (tip - x) * k + r - 1), Y(2 - reach * k), -2, 0);
    });
    // avuç, başparmak yastığı, bilek
    column(X(0), Y(-3), Y(42), (k) => (22 + Math.sin(k * 3.1) * 4 - k * k * 8) * 2, skin);
    oval(X(-13), Y(22), 24, 32, skin);
    strand(skin, X(-21), Y(8), X(-4), Y(36), -2, 16);
    strand(skin, X(-20), Y(6), X(16), Y(9), -2, -3);
    strand(skin, X(-14), Y(15), X(20), Y(7), -2, 3);
    fingers.forEach(([x, , , r], i) => {
      // kapanan parmak avucun üstüne kıvrılır
      if (f[i]! >= 1) { limb(X(x), Y(-8), r * 2, X(x * 0.9), Y(6), r * 1.8, skin); oval(X(x * 0.9), Y(7), r * 1.3, r, fog ? skin : '#ffd8c0'); }
      else strand(skin, X(x - r + 1), Y(1), X(x + r - 1), Y(1), -2, 2);
    });
    if (f[4]! < 1) {
      limb(X(-18), Y(24), 17, X(-31), Y(13), 13, skin);
      limb(X(-31), Y(13), 13, X(-39), Y(-1), 11, skin);
      strand(skin, X(-35), Y(9), X(-27), Y(15), -2);
    } else limb(X(-20), Y(22), 15, X(4), Y(15), 11, skin);
    if (fog) return finish();
    column(X(2), Y(40), Y(50), () => 32, skin);
    column(X(2), Y(45), Y(63), (k) => 40 + k * 8, '#3f8cd8');
    column(X(2), Y(45), Y(49), () => 42, '#f4f0ff');
    oval(X(14), Y(54), 5, 5, '#ffcc3c');
    return finish();
  });
}

// ---- resmi damga ----
/** El damgası; (0,0) lastik tabanın ortası. */
export function stamper() {
  show('stamper', 40, 72, () => {
    begin(160, 160);
    oval(80, 24, 24, 22, '#a8522c');
    column(80, 36, 84, (k) => 11 + k * k * 12, '#a8522c');
    oval(70, 15, 7, 5, '#e89858');
    column(80, 80, 96, () => 34, '#f0bc3c');
    column(80, 94, 124, (k) => 46 + Math.sin(k * 3.1) * 4, '#8c3c24');
    column(80, 104, 110, () => 52, '#f0bc3c');
    column(80, 124, 144, () => 62, '#c42c44');
    for (const x of [44, 80, 116]) oval(x, 134, 5, 5, '#ffcc3c');
    return finish();
  });
}

// ---- yapboz ----
/** İki yarım parça; (0,0) birleşme çizgisinin ortası. `side`: -1 sol (çıkıntılı), 1 sağ (girintili). */
export function puzzle(side: -1 | 1) {
  show(`p|${side}`, 40, 32, () => {
    begin(160, 128);
    // ortadaki tırnak soldan sağa geçer; her parçanın tepesinde de bir tırnak var
    const knob = (x: number, y: number) => Math.hypot(x - 91, y - 64) < 15;
    const crown = (x: number, y: number) => Math.hypot(x - (side < 0 ? 52 : 108), y - 16) < 12;
    const left = side < 0 ? 24 : 80, right = side < 0 ? 80 : 136;
    paint(side < 0 ? '#2cb4a4' : '#f4ac2c', [left, 2, right + 28, 112], (x, y) => {
      const body = x >= left && x < right && y >= 18 && y < 110;
      const rim = Math.min(x - left, right - x, y - 18, 110 - y);
      if (side < 0 ? !(body || knob(x, y) || crown(x, y)) : !(body || crown(x, y)) || knob(x, y)) return null;
      const u = (x - (left + right) / 2) / 28, v = (y - 64) / 46;
      return rim < 6 ? [u * 0.75, v * 0.75] : [u * 0.2, v * 0.2 - 0.1];
    });
    // göz kırpan küçük yüzler: iki arkadaş
    const cx = side < 0 ? 52 : 112;
    for (const x of [-11, 9]) { dot(cx + x, 52, 5, 9, '#24123c', 2); dot(cx + x, 52, 2, 3, '#ffffff', 4); }
    for (let x = -10; x <= 10; x++) dot(cx + x, 74 + Math.round(6 - (x / 10) ** 2 * 6), 1, 3, '#24123c', 2);
    for (const x of [-17, 13]) oval(cx + x, 70, 4.5, 3, '#ff7a80');
    return finish();
  });
}

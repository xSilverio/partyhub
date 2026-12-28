// Sahnelerin paylaştığı başlık, darbe efekti ve ekran parçalanması.
import { GAME_NAMES, type ScoreKey, type ThemeId } from '../../../types';
import { PALETTES } from './backdrop';
import { H, W, g, hash, layer, lerp, line, outlined, poly, smooth, twinkle, into, type Ctx, type Pt } from './kit';
import { title } from './title';

const TITLES: Record<ScoreKey, string[]> = {
  ice_breaker: ['ICE BREAKER'],
  nhie: ['BEN HİÇ...'],
  truth_or_dare: ['DOĞRULUK MU', 'CESARET Mİ?'],
  most_likely: ['EN ÇOK KİM...?'],
  vampire: ['VAMPİR KÖYLÜ'],
  know: ['BENİ TANIYOR', 'MUSUN?'],
  duel: ['1V1'],
  lookalike: ['KİM KENDİNE', 'BENZİYOR?'],
  whowrote: ['KİM YAZDI?'],
  taboo: ['TABU'],
  wavelength: ['AYNI DALGA'],
  charades: ['SESSİZ', 'SİNEMA'],
  twotruths: ['İKİ DOĞRU', 'BİR YALAN'],
};
// Adlar değişirse başlıklar da elle güncellenmeli.
export const titleFor = (game: ScoreKey) => TITLES[game] ?? [GAME_NAMES[game].toLocaleUpperCase('tr')];

/** Başlık `from` anında yukarıdan inip hafifçe seker. */
export function dropTitle(game: ScoreKey, theme: ThemeId, t: number, from: number) {
  if (t < from) return;
  const k = smooth(from, from + .5, t);
  title(titleFor(game), Math.round(lerp(-60, 14, k) + Math.sin(k * Math.PI) * 6), PALETTES[theme].title);
}

/** Anime darbesi: hız çizgileri ve yıldız patlaması. `since` darbeden geçen süre. */
export function impact(x: number, y: number, since: number, size = 1) {
  if (since <= 0 || since >= .32) return;
  const turn = Math.floor(since * 15) * .07;
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + turn, r = 82 + (i * 37) % 40;
    line([x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a) * 230, y + Math.sin(a) * 230], '#fff', i % 3 ? 1 : 2);
  }
  const k = (.55 + smooth(0, .12, since) * .65) * size;
  const star = (s: number) => Array.from({ length: 18 }, (_, i): Pt => {
    const a = i / 18 * Math.PI * 2, r = (i % 2 ? 14 : i % 4 ? 30 : 40) * s * k;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r * .65];
  });
  outlined(() => { poly(star(1), '#ffd45c'); poly(star(.6), '#fff'); });
}

/** Darbeden saçılan ışıltılar. */
export function sparks(x: number, y: number, since: number, colors = ['#fff', '#fff1a8', '#bdf0ff']) {
  if (since <= 0 || since >= 1) return;
  for (let i = 0; i < 18; i++) {
    const a = Math.PI * (.95 + ((i * .618) % 1) * 1.1), v = 55 + ((i * 53) % 110);
    twinkle(Math.round(x + Math.cos(a) * v * since), Math.round(y + Math.sin(a) * v * since + 120 * since * since), since < .6 ? 2 : 1, colors[i % colors.length]!);
  }
}

/** Sarsıntı kayması (piksel). */
export const shake = (t: number, since: number, power = 4): Pt => {
  if (since <= 0) return [0, 0];
  const s = Math.round(Math.exp(-since * 6) * power), f = Math.round(t * 15);
  return [f % 2 ? s : -s, f % 4 < 2 ? s : -s];
};

// ---- Ekran camı: çatlama ve parçalanıp düşme ----
const RAYS = 11;
/** `c` noktasından yayılan çatlak ağı: iki halka, `RAYS` ışın. */
function web(c: Pt) {
  const ring = (i: number, radius: number, salt: number): Pt => {
    const n = ((i % RAYS) + RAYS) % RAYS;
    const a = (n + hash(n, 11) * .55) / RAYS * Math.PI * 2;
    const r = radius * (.75 + hash(n, salt) * .5);
    return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
  };
  return Array.from({ length: RAYS }, (_, i) => ({
    ray: [c, ring(i, 38, 12), ring(i, 100, 13), ring(i, 420, 14)] as Pt[],
    next: [ring(i + 1, 38, 12), ring(i + 1, 100, 13), ring(i + 1, 420, 14)] as Pt[],
  }));
}

export function screenCracks(c: Pt, since: number) {
  const grow = smooth(0, .22, since);
  for (const { ray, next } of web(c)) {
    let done = grow * 3;
    for (let s = 0; s < 3 && done > 0; s++, done--) {
      const a = ray[s]!, b = ray[s + 1]!, k = Math.min(done, 1);
      const end: Pt = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
      line([a[0] + 1, a[1] + 1], [end[0] + 1, end[1] + 1], '#1a1c4a');
      line(a, end, '#fff', s === 0 ? 2 : 1);
      if (s < 2 && k === 1) line(b, next[s]!, '#e8f4ff');
    }
  }
}

let shot: Ctx;
/** `frame` ile çizilen görüntü cam parçalarına ayrılıp düşer; arkası saydam kalır. */
export function shatter(c: Pt, since: number, frame: () => void) {
  shot ??= layer();
  shot.clearRect(0, 0, W, H);
  into(shot, frame);
  const pieces: Pt[][] = [];
  for (const { ray, next } of web(c)) {
    pieces.push([ray[0]!, ray[1]!, next[0]!], [ray[1]!, ray[2]!, next[1]!, next[0]!], [ray[2]!, ray[3]!, next[2]!, next[1]!]);
  }
  pieces.forEach((p, i) => {
    const cx = p.reduce((n, v) => n + v[0], 0) / p.length, cy = p.reduce((n, v) => n + v[1], 0) / p.length;
    // merkezdekiler önce kopar
    const age = since - hash(i, 21) * .12 - (i % 3) * .08;
    const a = Math.max(age, 0);
    const dx = (cx - c[0]) * a * 1.1, dy = (cy - c[1]) * a * .5 - 40 * a + 420 * a * a;
    g.save();
    g.translate(cx + dx, cy + dy);
    g.rotate((hash(i, 22) - .5) * a * 4);
    g.translate(-cx, -cy);
    g.beginPath();
    p.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.save();
    g.clip();
    g.drawImage(shot.canvas, 0, 0);
    g.restore();
    p.forEach((v, j) => line(v, p[(j + 1) % p.length]!, age > 0 ? '#eef8ff' : '#fff'));
    g.restore();
  });
}

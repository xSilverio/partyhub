// Sessiz Sinema: perde açılır, spot ışığında bir oyuncu sözsüz oynar, klaket çarpar; sessiz film gibi iris kapanıp oyuna açılır.
import type { ThemeId } from '../../../types';
import { backdrop } from './backdrop';
import { dropTitle, impact, sparks } from './common';
import { H, W, disc, erase, g, into, layer, lerp, line, oval, outlined, poly, rect, round, smooth, stamp, type Ctx } from './kit';
import { CAST, person, type Mood } from './people';
import type { PixelScene } from './types';

const OPEN = .25, CLAP = 1.4, CLOSE = 2.8, HOLE = 3.35, END = 4.3;
const STAR_X = 150, FLOOR = 166;

function curtain(side: -1 | 1, open: number) {
  const edge = Math.round(lerp(160, 44, open));
  for (let i = 0; i < 9; i++) {
    const w = edge / 9, x = side < 0 ? i * w : W - (i + 1) * w;
    rect(x, 0, Math.ceil(w), 172, i % 2 ? '#8c1630' : '#c42a48');
    rect(side < 0 ? x : x + w - 2, 0, 2, 172, '#e8506a');
  }
  rect(side < 0 ? edge - 3 : W - edge, 0, 3, 172, '#5a0c20');
  // altın püsküllü kuşak
  if (open > .4) rect(side < 0 ? 0 : W - edge, 118, edge, 4, '#ffd45c');
}

/** Klaket; (0,0) kasanın sol üstündeki menteşe. */
function clapper(angle: number) {
  round(0, 0, 62, 40, 2, '#1c1e34');
  for (const [y, w] of [[13, 40], [21, 48], [29, 32]] as const) rect(7, y, w, 3, '#f4f0ff');
  const arm = (y: number, tilt: number) => {
    const at = (x: number, dy: number): [number, number] => [x * Math.cos(tilt) - dy * Math.sin(tilt), y + x * Math.sin(tilt) + dy * Math.cos(tilt)];
    poly([at(0, 0), at(62, 0), at(62, 9), at(0, 9)], '#f4f0ff');
    for (let i = 0; i < 4; i++) poly([at(i * 16, 0), at(i * 16 + 8, 0), at(i * 16 + 13, 9), at(i * 16 + 5, 9)], '#1c1e34');
  };
  arm(0, 0);
  arm(-10, -angle);
}

function world(t: number, theme: ThemeId) {
  backdrop(theme, t);
  // karartılmış salon ve ahşap sahne
  g.fillStyle = 'rgba(12, 6, 24, .72)';
  g.fillRect(0, 0, W, H);
  rect(0, 158, W, 22, '#6a3a24');
  for (let x = 0; x < W; x += 32) rect(x, 158, 1, 22, '#4a2616');
  rect(0, 158, W, 2, '#a8683c');
  // salınan spot
  const aim = STAR_X + Math.sin(t * 2.2) * 10;
  g.fillStyle = 'rgba(255, 240, 190, .26)';
  g.beginPath();
  g.moveTo(236, 0); g.lineTo(246, 0); g.lineTo(aim + 40, FLOOR); g.lineTo(aim - 40, FLOOR);
  g.fill();
  oval(aim, FLOOR, 40, 7, '#c8925c');
  // pandomim: her pozda başka bir şey anlatır
  const poses: [Mood, number][] = [['point', 1], ['shock', 0], ['happy', -1], ['point', -1]];
  const [mood, look] = poses[Math.floor(t * 2.6) % poses.length]!;
  person(STAR_X, FLOOR - Math.abs(Math.sin(t * 5.2)) * 4, CAST[1]!, mood, look, Math.floor(t * 5) % 2 === 0);
  // susturulmuş konuşma balonu
  const say = smooth(1.75, 1.95, t);
  if (say > 0) {
    stamp(() => {
      round(-18, -13, 36, 24, 8, '#fff');
      poly([[-10, 9], [-2, 9], [-14, 18]], '#fff');
      for (const x of [-8, 0, 8]) disc(x, -1, 2, '#4a5080');
      line([-15, 10], [13, -13], '#ff2f48', 4);
    }, STAR_X - 46, 112, say);
  }
  const shut = t < CLAP ? .55 * smooth(.6, 1, t) * (1 - smooth(CLAP - .12, CLAP, t)) : 0;
  stamp(() => clapper(shut), lerp(360, 208, smooth(.45, .95, t)), 116, 1.05, .08);
  impact(240, 112, t - CLAP, .8);
  sparks(236, 112, t - CLAP, ['#fff', '#ffd45c']);
  const open = smooth(OPEN, OPEN + .9, t);
  curtain(-1, open); curtain(1, open);
  // üst perde şeridi
  outlined(() => {
    for (let x = 0; x < W; x += 32) { rect(x, 0, 32, 6, '#a81c3a'); oval(x + 16, 6, 16, 6, '#c42a48'); }
  });
  dropTitle('charades', theme, t, .5);
}

let film: Ctx;
export const charadesScene: PixelScene = {
  duration: END,
  hush: CLOSE + .3,
  draw(t, theme) {
    if (t < CLOSE) return world(t, theme);
    if (t < HOLE) {
      // iris kapanır: oyuncunun yüzünde küçülen daire
      film ??= layer();
      film.clearRect(0, 0, W, H);
      into(film, () => world(t, theme));
      const r = lerp(210, 0, smooth(CLOSE, HOLE - .08, t));
      g.drawImage(film.canvas, 0, 0);
      g.fillStyle = '#0a0612';
      g.beginPath();
      g.rect(0, 0, W, H);
      g.arc(STAR_X, 118, Math.round(r), 0, Math.PI * 2, true);
      g.fill();
      return;
    }
    // siyah perdede açılan iris: altında oyun ekranı
    const r = lerp(0, 215, smooth(HOLE, END - .1, t) ** 1.4);
    rect(0, 0, W, H, '#0a0612');
    disc(160, 90, r + 5, '#ffd45c');
    erase(() => disc(160, 90, r, '#000'));
  },
};

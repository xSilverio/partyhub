// En Çok Kim: ışık kalabalıkta gezip birinde durur; dev parmak ekrana dokunur, pikseller dağılır.
import type { ThemeId } from '../../../types';
import { backdrop, foreground } from './backdrop';
import { dropTitle, impact, shake, sparks } from './common';
import { H, W, clamp, dither, erase, g, hash, lerp, outlined, poly, rect, round, smooth, stamp, disc, oval, twinkle } from './kit';
import type { PixelScene } from './types';

const LOCK = 2.6, POKE = 3.4, TAP = 3.85, END = 5.6;
const CAST = [
  ['#ff6b81', '#5a3420'], ['#4fd0a5', '#1a1230'], ['#ffc23d', '#c4502a'], ['#4da6ff', '#ffe27a'], ['#c56bff', '#2a1a20'], ['#ff8a3a', '#e8e0f0'],
] as const;
const XS = [62, 102, 142, 182, 222, 262];
const CHOSEN = 3;

function person(x: number, y: number, [shirt, hair]: readonly [string, string], mood: 'idle' | 'shock' | 'point', dir: number) {
  outlined(() => {
    rect(x - 7, y - 8, 5, 8, '#2b2f6a'); rect(x + 2, y - 8, 5, 8, '#2b2f6a');
    round(x - 10, y - 26, 21, 20, 5, shirt);
    round(x - 11, y - 46, 23, 22, 9, '#ffd2b0');
    round(x - 12, y - 49, 25, 11, 6, hair);
    rect(x - 12, y - 42, 4, 9, hair);
    if (mood === 'point') for (let i = 0; i < 14; i++) rect(x + dir * (8 + i), y - 20 - i * .5, 3, 3, i > 10 ? '#ffd2b0' : shirt);
  });
  const eye = mood === 'shock' ? 4 : 2;
  rect(x - 5 + (mood === 'point' ? dir * 2 : 0), y - 37, 2, eye, '#1a1c4a');
  rect(x + 4 + (mood === 'point' ? dir * 2 : 0), y - 37, 2, eye, '#1a1c4a');
  if (mood === 'shock') { oval(x + 1, y - 29, 2, 2, '#7a2038'); rect(x + 14, y - 46, 2, 4, '#9be4fb'); } else rect(x - 1, y - 30, 4, 1, '#c4607a');
}

/** (0,0) parmak ucu kameraya bakan yumruk. */
function finger() {
  round(-30, 2, 60, 46, 18, '#e89a7c');
  for (const x of [-30, 12]) round(x, 4, 18, 26, 8, '#ffc9a0');
  round(-22, 14, 18, 30, 8, '#ffc9a0');
  disc(0, 0, 15, '#ffc9a0');
  disc(-1, -1, 10, '#ffe3c8');
  oval(0, -5, 6, 4, '#ffb0b8');
  rect(-3, -7, 4, 2, '#fff');
  rect(-24, 46, 48, 14, '#c56bff');
}

function world(t: number, theme: ThemeId) {
  backdrop(theme, t);
  outlined(() => { rect(34, 150, 252, 10, '#7a4a8c'); rect(40, 160, 240, 20, '#4a2a5c'); });
  // gezinen ışık: giderek yavaşlayıp seçilende durur
  const u = clamp(t / LOCK);
  const spot = lerp(XS[CHOSEN]!, 160 + Math.sin(u * 15) * 110, (1 - u) ** 1.5);
  g.fillStyle = `rgba(10, 5, 40, ${smooth(.2, .8, t) * .5})`;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255, 244, 180, .22)';
  poly([[spot - 12, 0], [spot + 12, 0], [spot + 30, 152], [spot - 30, 152]], g.fillStyle);
  dither(Math.round(spot), 152, 30, 5, '#fff2a0');
  const locked = t >= LOCK;
  CAST.forEach((c, i) => {
    const hop = locked ? 0 : Math.round(Math.abs(Math.sin(t * 6 + i)) * 3);
    person(XS[i]!, 150 - hop, c, locked ? (i === CHOSEN ? 'shock' : 'point') : 'idle', Math.sign(XS[CHOSEN]! - XS[i]!));
  });
  if (locked) {
    const k = smooth(LOCK, LOCK + .35, t), y = Math.round(lerp(-20, 92, k) - Math.sin(k * Math.PI) * 8);
    outlined(() => poly([[XS[CHOSEN]! - 13, y], [XS[CHOSEN]! - 14, y - 14], [XS[CHOSEN]! - 6, y - 7], [XS[CHOSEN]!, y - 17], [XS[CHOSEN]! + 6, y - 7], [XS[CHOSEN]! + 14, y - 14], [XS[CHOSEN]! + 13, y]], '#ffd45c'));
    sparks(XS[CHOSEN]!, 90, t - LOCK - .3);
    twinkle(XS[CHOSEN]! + 16, 76, Math.floor(t * 8) % 2 ? 3 : 1, '#fff');
  }
  foreground(theme, t);
  dropTitle('most_likely', theme, t, 1.2);
}

// ışık yavaşladıkça seyrekleşen tıklar
const TICKS = Array.from({ length: 10 }, (_, i) => [LOCK * (1 - (1 - i / 10) ** 1.6), 'tick'] as const);

export const mostLikelyScene: PixelScene = {
  duration: END,
  cues: [...TICKS, [LOCK, 'fanfare'], [POKE, 'whoosh'], [TAP, 'hit'], [TAP + .35, 'sparkle']],
  draw(t, theme) {
    const [sx, sy] = shake(t, t - TAP, 6);
    g.save();
    g.translate(sx, sy);
    world(Math.min(t, TAP), theme);
    impact(160, 92, t - TAP, 1.4);
    g.restore();
    // dokunuş halkaları ve dokunulan yerden dağılan piksel blokları
    const since = t - TAP;
    if (since > 0) for (let n = 0; n < 3; n++) {
      const r = (since - n * .14) * 240;
      if (r > 0 && r < 240) for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2; rect(160 + Math.cos(a) * r, 92 + Math.sin(a) * r, 3, 3, '#fff'); }
    }
    const spread = (t - TAP - .35) / (END - TAP - .55);
    if (spread > 0) {
      const size = 10;
      for (let y = 0; y < H; y += size) for (let x = 0; x < W; x += size) {
        const at = Math.hypot(x + 5 - 160, y + 5 - 92) / 190 * .75 + hash(x, y) * .25;
        if (spread > at + .08) erase(() => rect(x, y, size, size, '#000'));
        else if (spread > at) rect(x + 1, y + 1, size - 2, size - 2, ['#fff', '#ffd45c', '#c56bff'][(x + y) % 3]!);
      }
    }
    if (t > POKE && since < .5) {
      const k = clamp((t - POKE) / (TAP - POKE)), back = smooth(TAP + .1, TAP + .5, t);
      stamp(finger, lerp(250, 160, k), lerp(230, 96, k) + back * 180, lerp(1, 2.5, k));
    }
  },
};

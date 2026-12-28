// En Çok Kim: ışık kalabalıkta gezip birinde durur; resmi damga ekrana basılır, pikseller dağılır.
import type { ThemeId } from '../../../types';
import { backdrop, foreground } from './backdrop';
import { dropTitle, impact, shake, sparks } from './common';
import { H, W, clamp, dither, erase, g, hash, lerp, outlined, poly, rect, smooth, stamp, disc, oval, twinkle } from './kit';
import { CAST, person } from './people';
import { stamper } from './props';
import { textAt } from './title';
import type { PixelScene } from './types';

const LOCK = 2.6, POKE = 3.4, TAP = 3.85, END = 5.6;
const XS = [62, 102, 142, 182, 222, 262];
const CHOSEN = 3;

/** Resmi mühür: kâğıt madalyon üstüne kırmızı mürekkep; mürekkepte küçük boşluklar kalır. */
function seal() {
  const red = '#d0203c', paper = '#fff4dc';
  // tırtıklı kenar
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; disc(Math.cos(a) * 66, Math.sin(a) * 50, 5, red); }
  oval(0, 0, 66, 50, red);
  oval(0, 0, 61, 45, paper);
  oval(0, 0, 55, 40, red);
  oval(0, 0, 52, 37, paper);
  twinkle(0, -26, 5, red); disc(0, -26, 2, red);
  rect(-48, -17, 97, 2, red);
  textAt('SENSİN', 0, -7, 2, red);
  rect(-48, 12, 97, 2, red);
  for (const x of [-18, 0, 18]) { twinkle(x, 24, x ? 4 : 5, red); disc(x, 24, x ? 1 : 2, red); }
  for (let i = 0; i < 90; i++) rect(hash(i, 61) * 110 - 55, hash(i, 62) * 76 - 38, 1, 1, paper);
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
    const mood = locked ? (i === CHOSEN ? 'shock' : 'point') : 'idle';
    person(XS[i]!, 152 - hop, c, mood, locked ? Math.sign(XS[CHOSEN]! - XS[i]!) : 0);
  });
  if (locked) {
    const k = smooth(LOCK, LOCK + .35, t), y = Math.round(lerp(-20, 84, k) - Math.sin(k * Math.PI) * 8);
    outlined(() => poly([[XS[CHOSEN]! - 13, y], [XS[CHOSEN]! - 14, y - 14], [XS[CHOSEN]! - 6, y - 7], [XS[CHOSEN]!, y - 17], [XS[CHOSEN]! + 6, y - 7], [XS[CHOSEN]! + 14, y - 14], [XS[CHOSEN]! + 13, y]], '#ffd45c'));
    sparks(XS[CHOSEN]!, 90, t - LOCK - .3);
    twinkle(XS[CHOSEN]! + 16, 76, Math.floor(t * 8) % 2 ? 3 : 1, '#fff');
  }
  foreground(theme, t);
  dropTitle('most_likely', theme, t, 1.2);
}

export const mostLikelyScene: PixelScene = {
  duration: END,
  draw(t, theme) {
    const [sx, sy] = shake(t, t - TAP, 6);
    g.save();
    g.translate(sx, sy);
    world(Math.min(t, TAP), theme);
    impact(160, 92, t - TAP, 1.4);
    // basılan mühür ekranda kalır
    if (t >= TAP) stamp(seal, 160, 96, lerp(1.25, 1.1, smooth(TAP, TAP + .2, t)), -.14, '#5a0a1c');
    g.restore();
    const spread = (t - TAP - .35) / (END - TAP - .55);
    if (spread > 0) {
      const size = 10;
      for (let y = 0; y < H; y += size) for (let x = 0; x < W; x += size) {
        const at = Math.hypot(x + 5 - 160, y + 5 - 92) / 190 * .75 + hash(x, y) * .25;
        if (spread > at + .08) erase(() => rect(x, y, size, size, '#000'));
        else if (spread > at) rect(x + 1, y + 1, size - 2, size - 2, ['#fff', '#ffd45c', '#c56bff'][(x + y) % 3]!);
      }
    }
    // damga yukarıdan iner, basıp geri kalkar
    const since = t - TAP;
    if (t > POKE && since < .55) {
      const k = clamp((t - POKE) / (TAP - POKE)), back = smooth(TAP + .12, TAP + .55, t);
      stamp(stamper, lerp(190, 160, k) + back * 60, lerp(-30, 112, k * k) - back * 230, lerp(1.6, 1.25, k), back * .5);
    }
  },
};

// Tıpkısının Aynısı: buğulu aynanın önündeki kişi eğilip kalkar, buğu silinince yansıması birebir çıkar; ayna çatlayıp dökülür.
import type { GameMode } from '../../../games';
import type { ThemeId } from '../../../types';
import { backdrop, foreground } from './backdrop';
import { dropTitle, impact, screenCracks, shake, shatter, sparks } from './common';
import { clamp, g, hash, into, layer, lerp, line, outlined, oval, rect, round, smooth, twinkle, H, W, type Ctx } from './kit';
import { CAST, person } from './people';
import type { PixelScene } from './types';

const CLEAR = 1.4, BREAK = 2.8, END = 4.3;
/** Ayna camı. */
const GX = 186, GY = 90, GW = 62, GH = 80, FLOOR = 168;

let glass: Ctx;
function mirror(t: number, x: number, mood: 'idle' | 'happy', bob: number) {
  outlined(() => {
    round(GX - 8, GY - 8, GW + 16, GH + 14, 8, '#d89a2c');
    round(GX - 5, GY - 5, GW + 10, GH + 8, 6, '#ffd45c');
    rect(GX - 12, GY + GH + 4, 12, 6, '#a8682c'); rect(GX + GW, GY + GH + 4, 12, 6, '#a8682c');
    oval(GX + GW / 2, GY - 9, 9, 5, '#ffd45c'); oval(GX + GW / 2, GY - 9, 4, 2, '#e8506a');
  });
  glass ??= layer();
  glass.clearRect(0, 0, W, H);
  into(glass, () => {
    rect(GX, GY, GW, GH, '#8cc4f0');
    rect(GX, GY + GH - 14, GW, 14, '#6aa0d0');
    // yansıma: aynı kişi, ters yön, aynı hareket
    person(GX + GW - (x - 78), FLOOR - bob - 2, CAST[0]!, mood, -1);
    line([GX + 6, GY + 26], [GX + 26, GY + 4], '#e0f4ff', 2);
    line([GX + 6, GY + 34], [GX + 34, GY + 4], '#c0e4ff');
    // buğu, HIT anında yukarıdan aşağı silinir
    const wiped = smooth(CLEAR - .3, CLEAR, t) * GH;
    for (let y = Math.round(wiped); y < GH; y += 2) {
      for (let i = 0; i < GW; i += 2) if (hash(i + y * 40, 81) > .14) rect(GX + i, GY + y, 2, 2, (i + y) % 4 ? '#d8e6f4' : '#c4d6ea');
    }
  });
  g.save();
  g.beginPath();
  g.rect(GX, GY, GW, GH);
  g.clip();
  g.drawImage(glass.canvas, 0, 0);
  g.restore();
}

function world(t: number, theme: ThemeId, mode?: GameMode) {
  backdrop(theme, t);
  const walk = smooth(0, .8, t), x = Math.round(lerp(-20, 112, walk));
  const after = t - CLEAR, mood = after > .1 ? 'happy' : 'idle';
  const bob = t < .8 ? 0 : Math.abs(Math.sin(clamp((t - .8) / 2) * Math.PI * 4)) * 7;
  mirror(t, x, mood, bob);
  person(x, FLOOR - bob, CAST[0]!, mood, 1, walk < 1 && Math.floor(t * 8) % 2 === 0);
  foreground(theme, t);
  impact(GX + GW / 2, GY + GH / 2, after, .9);
  sparks(GX + GW / 2, GY + GH / 2, after);
  if (after > .2) for (let i = 0; i < 5; i++) if ((Math.floor(t * 6) + i) % 3 === 0) twinkle(GX - 6 + i * 18, GY - 4 + ((i * 31) % 76), 3, '#fff');
  dropTitle('lookalike', theme, t, .3, mode);
}

const CENTER: [number, number] = [GX + GW / 2, GY + GH / 2];
export const lookalikeScene: PixelScene = {
  duration: END,
  draw(t, theme, mode) {
    if (t >= BREAK) return shatter(CENTER, t - BREAK, () => world(BREAK, theme, mode));
    const [x, y] = shake(t, t - CLEAR, 3);
    g.save();
    g.translate(x, y);
    world(t, theme, mode);
    g.restore();
    if (t > BREAK - .35) screenCracks(CENTER, t - (BREAK - .35));
  },
};

// Doğruluk mu Cesaret mi: masadaki şişe döner, ekrana yaklaşıp camı kaplar; içindeki akıp gidince oyun görünür.
import type { ThemeId } from '../../../types';
import { PALETTES, backdrop, foreground } from './backdrop';
import { dropTitle, shake, sparks } from './common';
import { H, W, clamp, dither, erase, g, lerp, line, oval, outlined, poly, rect, round, smooth, stamp, twinkle } from './kit';
import type { PixelScene } from './types';

const SPIN = .5, STOP = 2.9, FLY = 3.2, FULL = 4.05, DRAIN = 4.4, END = 5.6;
const GLASS = ['#1f9c6c', '#14724f', '#7ff0bc', '#0c4a36'] as const;

/** (0,0) merkezli şişe; boyun sağa bakar. */
function bottle() {
  round(-40, -15, 56, 30, 9, GLASS[0]);
  round(-40, 4, 56, 11, 6, GLASS[1]);
  poly([[12, -15], [28, -6], [28, 6], [12, 15]], GLASS[0]);
  rect(27, -6, 16, 12, GLASS[0]);
  rect(27, 2, 16, 4, GLASS[1]);
  rect(42, -8, 7, 16, '#ffd45c');
  rect(-26, -15, 26, 30, '#fff4e6');
  poly([[-13, -8], [-10, -1], [-3, -1], [-9, 3], [-6, 10], [-13, 6], [-20, 10], [-17, 3], [-23, -1], [-16, -1]], '#ff5c74');
  rect(-34, -11, 44, 3, GLASS[2]);
  rect(30, -4, 11, 2, GLASS[2]);
  rect(-37, -8, 3, 6, '#fff');
}

function table(accent: string) {
  outlined(() => {
    rect(122, 140, 8, 28, '#6a3a32');
    rect(190, 140, 8, 28, '#6a3a32');
    oval(160, 141, 80, 19, '#8a4a38');
    oval(160, 136, 80, 19, '#c4754c');
    oval(160, 136, 66, 14, '#d98c5c');
  });
  oval(160, 137, 28, 7, '#c4754c');
  for (const [x, c] of [[98, accent], [214, '#fff4e6']] as const) outlined(() => {
    rect(x, 120, 9, 14, c);
    oval(x + 4, 120, 5, 2, '#fff');
    rect(x + 1, 122, 2, 8, '#fff');
  });
}

/** Cam ekranı kaplar; `drain` ile dalgalı bir yüzey aşağı iner. */
function glass(k: number, drain: number) {
  if (drain <= 0) {
    g.fillStyle = `rgba(20, 114, 79, ${k})`;
    g.fillRect(0, 0, W, H);
  } else {
    const level = lerp(-14, H + 30, drain);
    for (let x = 0; x < W; x += 2) {
      const y = level + Math.sin(x * .06 + drain * 22) * 8 + Math.sin(x * .17 - drain * 31) * 3;
      rect(x, y, 2, H - y, GLASS[1]);
      rect(x, y, 2, 3, GLASS[2]);
      rect(x, y + 3, 2, 5, GLASS[0]);
    }
    for (let i = 0; i < 9; i++) oval(20 + i * 36, level - 8 - ((i * 23) % 30), 2, 4, GLASS[0]);
    erase(() => { if (drain >= 1) rect(0, 0, W, H, '#000'); });
  }
  if (k < .9 || drain > .2) return;
  // cam parıltıları ve kabarcıklar
  line([36, 6], [8, 150], GLASS[2], 7);
  line([52, 12], [34, 100], GLASS[2], 3);
  line([292, 30], [300, 168], GLASS[0], 9);
  for (let i = 0; i < 22; i++) {
    const x = 40 + ((i * 53) % 240), y = H - ((i * 31 + drain * 40 + k * 90) % H);
    oval(x, y, 1 + (i % 4), 1 + (i % 4), GLASS[0]);
    rect(x - 1, y - 1, 1, 1, '#d8fff0');
  }
}

function world(t: number, theme: ThemeId) {
  const [sx, sy] = shake(t, t - SPIN, 1);
  g.save();
  g.translate(sx, sy);
  backdrop(theme, t);
  table(PALETTES[theme].accent[0]!);
  // dönüş yavaşlayıp boyun kameraya (aşağı) dönerek durur
  const u = clamp((t - SPIN) / (STOP - SPIN));
  const angle = Math.PI / 2 - (1 - u) ** 3 * Math.PI * 14;
  if (t < FLY) {
    dither(160, 140, 40, 8, '#6a3a32');
    const slide = 1 - smooth(0, SPIN, t);
    stamp(bottle, 160, 128 - slide * 140, 1.1, angle);
    if (u > 0 && u < .6) for (let i = 0; i < 3; i++) {
      const a = angle - .5 - i * .35;
      line([160 + Math.cos(a) * 56, 128 + Math.sin(a) * 30], [160 + Math.cos(a - .3) * 56, 128 + Math.sin(a - .3) * 30], '#fff', 2);
    }
    if (u === 1) { sparks(160, 160, t - STOP); twinkle(160, 172, Math.floor(t * 8) % 2 ? 4 : 2, '#fff'); }
  }
  foreground(theme, t);
  dropTitle('truth_or_dare', theme, t, 1.6);
  g.restore();
}

// şişenin her yarım turunda bir tık; dönüş yavaşladıkça aralar açılır
const TICKS = Array.from({ length: 14 }, (_, i) => [SPIN + (STOP - SPIN) * (1 - (1 - i / 14) ** (1 / 3)), 'tick'] as const);

export const bottleScene: PixelScene = {
  duration: END,
  cues: [...TICKS, [STOP, 'ding'], [FLY, 'whoosh'], [FULL - .1, 'splash'], [DRAIN + .1, 'bubbles']],
  draw(t, theme) {
    if (t >= DRAIN) {
      glass(1, smooth(DRAIN, END - .15, t));
      return;
    }
    world(t, theme);
    if (t >= FLY) {
      const k = clamp((t - FLY) / (FULL - FLY));
      stamp(bottle, 160, lerp(128, 96, k), 1.1 + k ** 2 * 11, Math.PI / 2 + Math.sin(k * Math.PI) * .3);
      glass(smooth(FULL - .3, FULL, t), 0);
    }
  },
};

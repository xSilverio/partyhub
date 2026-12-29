// Tabu: kelime kartı döner, yasaklı kelimeler tek tek karalanır, üstüne YASAK mührü iner ve ekran camı kırılır.
import type { ThemeId } from '../../../types';
import { backdrop, foreground } from './backdrop';
import { dropTitle, impact, screenCracks, shake, shatter, sparks } from './common';
import { g, lerp, line, outlined, rect, round, smooth, stamp } from './kit';
import { stamper } from './props';
import { textAt } from './title';
import type { PixelScene } from './types';

const FLIP = .35, SEALED = 1.4, BREAK = 2.8, END = 4.3;
const CX = 160, CY = 116;

/** `turn` -1 arka yüz, 1 ön yüz; aradaki değerlerde kart daralır. */
function card(turn: number, t: number) {
  const w = Math.max(3, Math.round(Math.abs(turn) * 94)), h = 112, x = CX - w / 2, y = CY - h / 2;
  outlined(() => {
    round(x, y, w, h, 5, '#fff8e6');
    if (turn < 0) {
      round(x + 4 * w / 94, y + 5, w * .9, h - 10, 4, '#6a2ca0');
      if (w > 60) textAt('?', CX, CY - 14, 4, '#ffd45c');
      return;
    }
    // hedef kelime: koyu bant; altında kırmızı yasak bölgesi
    rect(x + w * .14, y + 13, w * .72, 9, '#1a1c4a');
    rect(x, y + 34, w, h - 40, '#8a1226');
    rect(x, y + 34, w, 3, '#ff4d5e');
    for (let i = 0; i < 4; i++) {
      const by = y + 44 + i * 16, bw = w * [.6, .72, .5, .66][i]!;
      rect(CX - bw / 2, by, bw, 8, '#ffd9de');
      const cut = smooth(.85 + i * .12, .97 + i * .12, t);
      if (cut > 0) line([CX - bw / 2 - 4, by + 4], [lerp(CX - bw / 2 - 4, CX + bw / 2 + 4, cut), by + 4], '#ff2f48', 3);
    }
  });
}

/** Mühür izi. */
function seal(k: number) {
  stamp(() => {
    round(-52, -15, 104, 30, 5, '#ff2f48');
    round(-48, -11, 96, 22, 4, '#fff8e6');
    textAt('YASAK', 0, -7, 2, '#e8243c');
  }, CX, CY + 14, lerp(1.5, 1.05, k), -.22);
}

function world(t: number, theme: ThemeId) {
  backdrop(theme, t);
  foreground(theme, t);
  card(Math.sin(lerp(-Math.PI / 2, Math.PI / 2, smooth(FLIP, FLIP + .45, t))), t);
  const since = t - SEALED;
  if (since > 0) seal(smooth(0, .15, since));
  // lastik damga hızla iner, basar ve yukarı kaçar
  const down = smooth(SEALED - .3, SEALED, t) ** 2, away = smooth(SEALED + .15, SEALED + .6, t);
  if (t > SEALED - .3 && away < 1) stamp(stamper, CX + 6, lerp(-60, CY + 14, down) - away * 190, 1.5, -.1);
  impact(CX, CY + 10, since, 1.2);
  sparks(CX, CY, since, ['#fff', '#ff8a9a', '#ffd45c']);
  dropTitle('taboo', theme, t, .3);
}

export const tabooScene: PixelScene = {
  duration: END,
  draw(t, theme) {
    if (t >= BREAK) return shatter([CX, CY], t - BREAK, () => world(BREAK, theme));
    const [x, y] = shake(t, t - SEALED, 6);
    g.save();
    g.translate(x, y);
    world(t, theme);
    g.restore();
    if (t > BREAK - .35) screenCracks([CX, CY], t - (BREAK - .35));
  },
};

// Kim Yazdı?: mühürlü zarf düşer, mum mühür kırılır, imzasız mektup çıkar; kâğıt ekranı kaplar ve ortadan yırtılır.
import type { ThemeId } from '../../../types';
import { backdrop, foreground } from './backdrop';
import { dropTitle, impact, shake, sparks } from './common';
import { H, W, clamp, disc, erase, g, hash, lerp, line, outlined, poly, rect, round, smooth, stamp } from './kit';
import { CAST, person } from './people';
import { textAt } from './title';
import type { PixelScene } from './types';

const DROP = .3, SEAL = 1.4, GROW = 2.7, TEAR = 3.2, END = 4.3;
const CX = 160, CY = 132;
const PAPER = '#fff4d6';

function letter(rise: number) {
  if (rise <= 0) return;
  const y = lerp(-30, -84, rise);
  round(-40, y, 80, 74, 2, PAPER);
  for (let i = 0; i < 3; i++) rect(-30, y + 7 + i * 7, 60 - (i * 17) % 23, 3, '#7a88b8');
  // imza yeri: isim yok, soru işareti var
  textAt('?', 0, y + 30, 3, '#e8243c');
}

function envelope(open: number, broken: number) {
  // kapak, açılınca mektubun arkasına kalkar
  if (open > .5) poly([[-54, -30], [54, -30], [0, lerp(-30, -66, open * 2 - 1)]], '#c89858');
  letter(smooth(.5, 1, open));
  round(-54, -30, 108, 62, 3, '#f0c47c');
  poly([[-54, 32], [0, -4], [54, 32]], '#e0ac5c');
  line([-54, -30], [0, 4], '#c89858', 2);
  line([54, -30], [0, 4], '#c89858', 2);
  if (open <= .5) poly([[-54, -30], [54, -30], [0, lerp(8, -30, open * 2)]], '#d8a050');
  if (broken < 1) {
    for (const s of [-1, 1]) {
      const dx = s * broken * 26, dy = broken * broken * 40;
      for (let y = -9; y <= 9; y++) {
        const w = Math.round(Math.sqrt(81 - y * y)), jag = broken ? Math.abs(y % 4) - 1 : 0;
        rect(s < 0 ? dx - w : dx + jag, y + 2 + dy, w, 1, '#d42844');
      }
    }
    if (!broken) { disc(-2, 0, 3, '#ff7a8c'); textAt('?', 0, -2, 1, '#fff'); }
  }
}

function world(t: number, theme: ThemeId) {
  backdrop(theme, t);
  // iki şüpheli: biri bakınca öteki başka yere bakar
  const turn = Math.floor(t * 2) % 2 ? 1 : -1;
  const come = smooth(.5, 1.1, t);
  person(lerp(-30, 52, come), 170, CAST[4]!, t > SEAL ? 'shock' : 'idle', turn);
  person(lerp(350, 268, come), 170, CAST[2]!, t > SEAL ? 'shock' : 'idle', -turn);
  foreground(theme, t);
  const fall = smooth(DROP, DROP + .55, t);
  const bounce = Math.abs(Math.sin(clamp((t - DROP - .55) / .4) * Math.PI)) * 7 * (t < SEAL ? 1 : 0);
  stamp(() => envelope(smooth(SEAL, SEAL + .6, t), clamp((t - SEAL) / .5)), CX, lerp(-60, CY, fall * fall) - bounce, 1, lerp(1.6, 0, fall));
  impact(CX, CY, t - SEAL, .8);
  sparks(CX, CY, t - SEAL, ['#ff7a8c', '#ffd45c', '#fff']);
  dropTitle('whowrote', theme, t, .3);
}

/** Yırtık çizgisinin `y` satırındaki sapması. */
const jag = (y: number) => (Math.floor(y / 6) % 2 ? 5 : -5) + (hash(Math.floor(y / 6), 71) - .5) * 9;

export const whowroteScene: PixelScene = {
  duration: END,
  hush: GROW + .15,
  draw(t, theme) {
    if (t < TEAR) {
      const [x, y] = shake(t, t - SEAL, 4);
      g.save();
      g.translate(x, y);
      world(Math.min(t, GROW), theme);
      g.restore();
      // mektup büyüyüp ekranı kaplar
      const k = smooth(GROW, TEAR - .1, t);
      if (k > 0) {
        const w = lerp(80, W + 8, k), h = lerp(74, H + 8, k), top = lerp(CY - 84, -4, k), left = CX - w / 2;
        outlined(() => rect(left, top, w, h, PAPER));
        for (let i = 0; i < 3; i++) rect(left + w * .12, top + h * (.16 + i * .12), w * (.76 - ((i * 17) % 23) / 100), Math.max(3, h * .04), '#7a88b8');
        textAt('?', CX, top + h * .54, Math.round(lerp(3, 8, k)), '#e8243c');
      }
      return;
    }
    const k = smooth(TEAR, END - .1, t), shift = k * k * 190;
    rect(0, 0, W, H, PAPER);
    for (let i = 0; i < 3; i++) rect(W * .12, H * (.16 + i * .12), W * (.76 - ((i * 17) % 23) / 100), 7, '#7a88b8');
    textAt('?', CX, H * .54, 8, '#e8243c');
    // iki yarı yanlara kayar gibi görünsün diye açıklık ortadan büyür
    const gap = smooth(TEAR, TEAR + .15, t) * 4 + shift;
    for (let y = 0; y < H; y += 2) rect(CX + jag(y) - gap - 3, y, gap * 2 + 6, 2, '#d8b878');
    erase(() => { for (let y = 0; y < H; y += 2) rect(CX + jag(y) - gap, y, gap * 2, 2, '#000'); });
  },
};

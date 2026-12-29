// İki Doğru Bir Yalan: üç kart sırayla döner; ikisi doğru çıkar, üçüncüdeki yalancının burnu uzayıp ekran camını deler.
import type { ThemeId } from '../../../types';
import { backdrop, foreground } from './backdrop';
import { dropTitle, icon, impact, screenCracks, shake, shatter, sparks } from './common';
import { disc, g, lerp, line, outlined, oval, poly, rect, round, smooth, stamp } from './kit';
import { textAt } from './title';
import type { PixelScene } from './types';

const TURNS = [.8, 1.1, 1.4] as const, LIE = 1.4, BREAK = 2.8, END = 4.3;
const X = [68, 160, 252] as const, Y = 132;

function card(i: number, t: number) {
  const drop = smooth(.2 + i * .12, .6 + i * .12, t);
  const turn = Math.sin(lerp(-Math.PI / 2, Math.PI / 2, smooth(TURNS[i]! - .2, TURNS[i]! + .02, t)));
  const w = Math.max(3, Math.round(Math.abs(turn) * 66)), lie = i === 2;
  const x = X[i]!, y = lerp(-60, Y, drop);
  outlined(() => {
    round(x - w / 2, y - 40, w, 80, 5, '#fff8e6');
    round(x - w * .44, y - 36, w * .88, 72, 4, turn < 0 ? '#3a4ac0' : lie ? '#ffb0b8' : '#b8f0c8');
    if (turn < 0 && w > 40) textAt(String('?'), x, y - 14, 4, '#ffd45c');
  });
  if (turn < .9) return;
  if (!lie) return stamp(() => icon('check', 4), x, y - 24, 1);
  liar(x, y, t - LIE);
}

/** Yalancı yüzü; burun `since` ile uzar. */
function liar(x: number, y: number, since: number) {
  const nose = smooth(.15, 1.05, since), sweat = (since * 1.5) % 1;
  outlined(() => {
    disc(x, y, 23, '#ffc89c');
    for (const s of [-1, 1]) { oval(x + s * 9, y - 6, 5, 6, '#fff'); disc(x + s * 9 - Math.round(nose * 3), y - 5 + Math.round(nose * 2), 2, '#1a1c4a'); }
    line([x - 15, y - 16], [x - 5, y - 13], '#8a4a2c', 2); line([x + 15, y - 16], [x + 5, y - 13], '#8a4a2c', 2);
    poly([[x - 9, y + 14], [x + 9, y + 11], [x + 7, y + 15], [x - 7, y + 17]], '#8c2c44');
  });
  rect(x + 19, y - 16 + sweat * 22, 3, 4, '#5cc8ff');
  // burun sola, kameraya doğru uzar ve kalınlaşır
  const tipX = lerp(x, 160, nose), tipY = lerp(y + 3, 112, nose);
  outlined(() => {
    for (let i = 0; i <= 40; i++) {
      const k = i / 40;
      disc(lerp(x, tipX, k), lerp(y + 3, tipY, k), Math.round(lerp(3, 3 + nose * 9, k)), k > .9 ? '#ff9a7a' : '#f0ac7c');
    }
    disc(tipX - 3, tipY - 3, Math.round(1 + nose * 3), '#ffe0c8');
  });
}

function world(t: number, theme: ThemeId) {
  backdrop(theme, t);
  foreground(theme, t);
  for (const i of [0, 1, 2]) card(i, t);
  sparks(X[0], Y - 10, t - TURNS[0], ['#8cf0a8', '#fff']);
  sparks(X[1], Y - 10, t - TURNS[1], ['#8cf0a8', '#fff']);
  impact(X[2], Y, t - LIE, .8);
  dropTitle('twotruths', theme, t, .2);
}

const HOLE: [number, number] = [160, 112];
export const twotruthsScene: PixelScene = {
  duration: END,
  draw(t, theme) {
    if (t >= BREAK) return shatter(HOLE, t - BREAK, () => world(BREAK, theme));
    const [x, y] = shake(t, Math.max(t - LIE, t - (BREAK - .35) > 0 ? t - (BREAK - .35) : 0), 3);
    g.save();
    g.translate(x, y);
    world(t, theme);
    g.restore();
    if (t > BREAK - .35) screenCracks(HOLE, t - (BREAK - .35));
  },
};

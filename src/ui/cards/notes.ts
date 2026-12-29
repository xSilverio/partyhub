// Kartın alt satırı: gizli bilgi varsa uyarı, yoksa oyunun kısa kuralı. Ayrıca puan çarpanından zorluk adı.
import type { PrivateView, PublicGame } from '../../engine/views';
import { infoOf } from '../../games';
import { LEVEL_TIERS, snap } from '../../score';
import { DIFFICULTIES, type Difficulty } from '../../types';

/** Çarpanın ait olduğu zorluk. */
export const levelOf = (x: number | undefined): Difficulty | undefined =>
  x === undefined ? undefined : DIFFICULTIES.find((d) => LEVEL_TIERS[d].includes(snap(x)));

export interface Note {
  text: string;
  /** Ekranda gizli bilgi varsa rozetin yazısı. */
  secret?: string;
}

/** `me` verilmezse TV: kişisel uyarı çıkmaz. */
export function noteFor(g: PublicGame, me?: PrivateView): Note {
  const rule = { text: infoOf(g.id, g.mode).rule };
  if (!me) return rule;
  const card = me.game?.card;
  if (g.id === 'taboo' && card) return { secret: 'Gizli kart', text: card.telling ? 'Kartı takımına gösterme.' : 'Kartı anlatan takıma gösterme.' };
  if (g.id === 'charades' && card) return { secret: 'Sadece sen görürsün', text: 'Filmi kimseye gösterme.' };
  if (g.id === 'vampire') return { secret: 'Rolün gizli', text: 'Rolünü ve seçimini belli etme.' };
  if (g.phase === 'write') {
    if (g.id === 'whowrote') return { secret: 'Sadece sen görürsün', text: 'Cevabın isimsiz gösterilir.' };
    if (g.id === 'twotruths') return { secret: 'Sadece sen görürsün', text: 'Cümlelerin karışık sırayla gösterilir.' };
    if (g.id === 'wavelength' && me.game?.team) return { secret: 'Sadece sen görürsün', text: 'Cevaplar herkes yazınca açılır.' };
  }
  if (g.phase === 'guess' && !me.game?.action && me.game?.info) return { secret: 'Sadece sen görürsün', text: 'Senin yazdığın gösteriliyor.' };
  if (g.phase === 'answer' || g.phase === 'ask') return { text: 'Cevaplar herkes bitince açılır.' };
  if (g.phase === 'vote' || g.phase === 'guess') return { text: 'Seçimler herkes bitince açılır.' };
  return rule;
}

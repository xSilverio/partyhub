// Tabu kartı: üstte anlatılacak kelime, altta ayrı bir blokta yasaklı kelimeler.
import type { PrivateGame } from '../../engine/views';
import { useFit } from './fit';

export function TabooWords({ card }: { card: NonNullable<PrivateGame['card']> }) {
  const word = useFit<HTMLDivElement>(card.word);
  return (
    <>
      <div class="tb-target">
        <small>{card.telling ? 'Bunu anlat' : 'Anlatılan kelime'}</small>
        <div class="tb-word" ref={word}>{card.word}</div>
      </div>
      <section class="tb-ban">
        <h3><span aria-hidden="true">⛔</span> Yasaklı kelimeler</h3>
        <ul>
          {card.banned?.map((b) => <li key={b}><span aria-hidden="true">✖</span> {b}</li>)}
        </ul>
      </section>
    </>
  );
}

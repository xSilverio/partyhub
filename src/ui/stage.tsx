// TV ana sahne içeriği. Oyun sahneleri Faz 5-6'da genişler.
import type { PublicView } from '../engine/views';

export function Stage({ view }: { view: PublicView }) {
  return (
    <div class="stage-inner">
      <h1>Party Hub</h1>
      <p class="muted">{view.players.length} oyuncu hazır. GM bir oyun seçsin.</p>
    </div>
  );
}

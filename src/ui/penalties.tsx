import type { PublicView } from '../engine/views';

/** Aralığın en iyisi ve en kötüsünün cezaları; `mine` verilirse o oyuncununki vurgulanır. */
export function Penalties({ list, mine }: { list: PublicView['penalties']; mine?: string }) {
  if (!list.length) return null;
  return (
    <div class={`card ${list.some((p) => p.id === mine) ? 'penalty' : ''}`}>
      <b>Ceza zamanı</b>
      {list.map((p) => (
        <div key={p.id}>
          {p.best ? '🏆 En iyi' : '🐌 En kötü'} · <b>{p.id === mine ? 'Sen' : p.name}</b>: {p.text}
        </div>
      ))}
    </div>
  );
}

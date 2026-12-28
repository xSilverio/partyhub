import type { PublicView } from '../engine/views';

/** O turun cezaları; `mine` verilirse o oyuncunun cezası vurgulanır. */
export function Penalties({ list, mine }: { list: PublicView['penalties']; mine?: string }) {
  if (!list.length) return null;
  return (
    <div class={`card ${list.some((p) => p.id === mine) ? 'penalty' : ''}`}>
      <b>Ceza zamanı</b>
      {list.map((p, i) => <div key={i}>{p.id === mine ? <b>Sen: </b> : `${p.name}: `}{p.text}</div>)}
    </div>
  );
}

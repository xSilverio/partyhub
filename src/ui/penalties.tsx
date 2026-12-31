import type { PublicView } from '../engine/views';
import { Mini } from './cards/cast';

/** Aralığın en iyisi ve en kötüsünün cezaları; `mine` verilirse o oyuncununki vurgulanır, `players` verilirse (TV) karakterler de görünür. */
export function Penalties({ list, mine, players }: { list: PublicView['penalties']; mine?: string; players?: PublicView['players'] }) {
  if (!list.length) return null;
  return (
    <div class={`card ${list.some((p) => p.id === mine) ? 'penalty' : ''}`}>
      <b>Ceza zamanı</b>
      {list.map((p) => (
        <div key={p.id}>
          {p.best ? '🏆 En iyi' : '🐌 En kötü'} · <b>{p.id === mine ? 'Sen' : players?.some((x) => x.id === p.id) ? <Mini id={p.id} players={players} pose={p.best ? 'happy' : 'shock'} /> : p.name}</b>: {p.text}
        </div>
      ))}
      {list.some((p) => p.level === 'extreme') && <div class="muted">İstemeyen pas geçer; yerine bir shot ya da bir bardak su içer.</div>}
    </div>
  );
}

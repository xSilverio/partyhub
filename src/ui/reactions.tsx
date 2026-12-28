// Telefondan emoji tepkisi: telefonda düğme satırı, TV'de yükselen piksel simgeler.
import { useEffect, useRef, useState } from 'preact/hooks';
import { REACTIONS, type Reaction, type ReactionEvent } from '../reactions';
import { PixelIcon } from './scenes/PixelIcon';

export function ReactionBar({ send }: { send: (type: string, value?: string) => void }) {
  return (
    <div class="react-bar">
      {(Object.keys(REACTIONS) as Reaction[]).map((r) => (
        <button key={r} aria-label={REACTIONS[r].label} onClick={() => send('react', r)}>
          <PixelIcon name={REACTIONS[r].icon} />
        </button>
      ))}
    </div>
  );
}

export function ReactionRain({ events }: { events: ReactionEvent[] }) {
  // Sayfa açılmadan önceki tepkiler oynatılmaz.
  const last = useRef<number | null>(null);
  const [flying, setFlying] = useState<ReactionEvent[]>([]);
  const newest = events.at(-1)?.n ?? 0;
  useEffect(() => {
    if (last.current !== null) {
      const fresh = events.filter((e) => e.n > last.current!);
      if (fresh.length) setFlying((list) => [...list, ...fresh].slice(-30));
    }
    last.current = newest;
  }, [newest]);
  return (
    <div class="react-rain" aria-hidden="true">
      {flying.map((e) => (
        <figure key={e.n} style={{ left: `${5 + ((e.n * 37) % 88)}%` }} onAnimationEnd={() => setFlying((list) => list.filter((x) => x.n !== e.n))}>
          <PixelIcon name={REACTIONS[e.r].icon} />
          <figcaption>{e.by}</figcaption>
        </figure>
      ))}
    </div>
  );
}

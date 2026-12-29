// TV'de 1v1: süren eşleşmeler ve yeni biten düellonun sonucu (grup oyunu olsun olmasın).
import { useEffect, useRef, useState } from 'preact/hooks';
import type { PublicView } from '../engine/views';

const SHOW_MS = 10000;
const HAND: Record<string, string> = { rock: '🪨', paper: '📄', scissors: '✂️' };

export function DuelLines({ view }: { view: PublicView }) {
  const name = (id: string) => view.players.find((p) => p.id === id)?.name ?? '?';
  const done = view.duels.filter((d) => d.status === 'done');
  // Ekran açılmadan biten düellolar tekrar duyurulmaz.
  const seen = useRef(new Set(done.map((d) => d.id)));
  const [fresh, setFresh] = useState<string[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    for (const d of done) {
      if (seen.current.has(d.id)) continue;
      seen.current.add(d.id);
      setFresh((ids) => [...ids, d.id]);
      timers.current.push(setTimeout(() => setFresh((ids) => ids.filter((id) => id !== d.id)), SHOW_MS));
    }
  }, [done.map((d) => d.id).join()]);

  return (
    <>
      {view.duels.filter((d) => d.status === 'picking').map((d) => <p key={d.id}>⚔️ {name(d.a)} vs {name(d.b)}</p>)}
      {done.filter((d) => fresh.includes(d.id)).map((d) => (
        <div class="card" key={d.id}>
          ⚔️ {name(d.a)} {HAND[d.picks?.[d.a] ?? '']} · {name(d.b)} {HAND[d.picks?.[d.b] ?? '']}
          <b> — {d.winnerId ? `${name(d.winnerId)} kazandı!` : 'Berabere!'}</b>
        </div>
      ))}
    </>
  );
}

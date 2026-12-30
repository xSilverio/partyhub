// TV'de Düello: süren eşleşmeler ve yeni biten düellonun sonucu (grup oyunu olsun olmasın).
import { useEffect, useRef, useState } from 'preact/hooks';
import { DUEL_KINDS, scoreText, showPick } from '../duels';
import type { PublicView } from '../engine/views';
import { Mini } from './cards/cast';

const SHOW_MS = 10000;

/** `live`: yalnızca sürenler; biten düelloyu oyun akışı duyurur. */
export function DuelLines({ view, live }: { view: PublicView; live?: boolean }) {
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
      {view.duels.filter((d) => d.status === 'picking').map((d) => <p class="duel-line" key={d.id}>{DUEL_KINDS[d.kind].icon} <Mini id={d.a} players={view.players} /> {d.rounds > 1 ? <b>{scoreText(d, d.a, d.b)}</b> : 'VS'} <Mini id={d.b} players={view.players} /></p>)}
      {!live && done.filter((d) => fresh.includes(d.id)).map((d) => (
        <div class="card" key={d.id}>
          ⚔️ <Mini id={d.a} players={view.players} pose={d.winnerId === d.a ? 'happy' : 'idle'} /> {d.rounds > 1 ? <b>{scoreText(d, d.a, d.b)}</b> : <>{showPick(d.picks?.[d.a])} · </>}<Mini id={d.b} players={view.players} pose={d.winnerId === d.b ? 'happy' : 'idle'} /> {d.rounds > 1 ? '' : showPick(d.picks?.[d.b])}
          <b> — {d.winnerId ? `${name(d.winnerId)} kazandı!` : 'Berabere!'}</b>
        </div>
      ))}
    </>
  );
}

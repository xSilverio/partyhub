// TV sahnesinin altındaki oyun akışı: son hamle uzaktan okunacak kadar büyük, öncekiler tek satır.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { PublicView } from '../engine/views';
import { FOCUS_MS, movesBetween, pushMoves, splitFocus, type Move } from './flow-moves';
import { EmojiIcon } from './scenes/PixelIcon';
import './flow.css';

/** Her görünümde bağlı kalır; `hidden` iken de hamleleri izler. */
export function Flow({ view, hidden, compact }: { view: PublicView; hidden?: boolean; compact?: boolean }) {
  const previous = useRef(view);
  const [feed, setFeed] = useState<Move[]>([]);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const moves = movesBetween(previous.current, view, Date.now());
    previous.current = view;
    if (!moves.length) return;
    setFeed((f) => pushMoves(f, moves));
    setNow(Date.now());
    // Önemli hamlenin süresi dolunca büyük satır en yenisine geçer.
    if (moves.some((m) => m.big)) setTimeout(() => setNow(Date.now()), FOCUS_MS + 50);
  }, [view]);

  const { focus, rest } = splitFocus(feed, now);
  if (hidden || !focus) return null;
  return (
    <section class={`flow ${compact ? 'compact' : ''}`} aria-label="Oyun akışı">
      <div class={`flow-now ${focus.big ? 'hot' : ''}`} key={focus.id}>
        <span class="flow-icon"><EmojiIcon emoji={focus.icon} /></span>
        <b class="flow-text">{focus.text}</b>
        {focus.note && <span class="flow-note">{focus.note}</span>}
      </div>
      {!compact && rest.length > 0 && (
        <ul class="flow-old">
          {rest.slice(0, 2).map((m) => (
            <li key={m.id}><EmojiIcon emoji={m.icon} /><span>{m.text}</span>{/* Dar satırda yalnızca kısa not (3/8, +10) kalır. */}{m.note && m.note.length <= 6 && <b>{m.note}</b>}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

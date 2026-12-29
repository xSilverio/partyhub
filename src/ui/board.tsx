// TV sağ sütunu: oyunla birlikte ilerleyen oyuncu panosu. Yalnızca herkese açık durumu kullanır.
import { useRef } from 'preact/hooks';
import type { PublicView } from '../engine/views';
import { REACTIONS } from '../reactions';
import { infoOf } from '../games';
import { DIFFICULTY_NAMES } from '../types';
import { Avatar } from './avatar';
import { useAutoScroll } from './auto-scroll';
import { PixelIcon } from './scenes/PixelIcon';

export function Board({ view }: { view: PublicView }) {
  const g = view.game;
  const scroller = useAutoScroll<HTMLDivElement>();
  // Sayfa açılmadan önceki tepkiler gösterilmez.
  const seen = useRef(view.reactions.at(-1)?.n ?? 0);
  const points = (id: string) => g?.gained?.[id] ?? 0;
  const rows = [...view.players].sort((a, b) => points(b.id) - points(a.id));
  const best = Math.max(0, ...rows.map((p) => points(p.id)));
  const busy = (id: string) =>
    view.duels.some((d) => d.status !== 'done' && (d.a === id || d.b === id)) ? '⚔️' : view.ices.some((s) => !s.pending && (s.a === id || s.b === id)) ? '🧊' : '';
  const waiting = !!g?.answered && !g.reveal;

  return (
    <div class="card board-card">
      <div class="muted">{g ? `${infoOf(g.id, g.mode).name} · bu oyunun puanları` : `Oyuncular · ${view.difficulties.map((d) => DIFFICULTY_NAMES[d]).join(' + ')}`}</div>
      {g?.progress && !g.reveal && (
        <>
          <div class="board-bar"><i style={{ width: `${(100 * g.progress.done) / Math.max(1, g.progress.total)}%` }} /></div>
          <div class="muted">{g.progress.done}/{g.progress.total} cevapladı</div>
        </>
      )}
      <div class={`board-rows ${rows.length > 10 ? 'two' : ''}`} ref={scroller}>
      {rows.map((p) => {
        const turn = g?.activeId === p.id;
        const done = waiting && g!.answered!.includes(p.id);
        const dead = !!g?.alive && !g.alive.includes(p.id);
        const penalty = view.penalties.some((x) => x.id === p.id);
        const score = points(p.id);
        const react = view.reactions.filter((r) => r.by === p.name && r.n > seen.current).at(-1);
        return (
          <div key={p.id} class={`board-row ${turn ? 'turn' : ''} ${done ? 'done' : ''} ${dead ? 'dead' : ''} ${p.online ? '' : 'off'} ${score ? 'scored' : ''}`}>
            <span class="board-face">
              {p.avatar ? <Avatar code={p.avatar} size={0.6} mood={done || (score > 0 && score === best) ? 'happy' : 'idle'} /> : p.online ? '🟢' : '⚪'}
            </span>
            <span class="board-name">{p.name}{p.id === view.gmId ? ' 👑' : ''}</span>
            {react && (
              <span key={react.n} class="board-react"><PixelIcon name={REACTIONS[react.r].icon} /></span>
            )}
            <span>
              {busy(p.id)}
              {penalty && '🥃'}
              {!view.started ? (p.avatar ? '✅' : '✏️') : dead ? '💀' : turn ? '🎯' : waiting ? (done ? '✅' : '⏳') : ''}
            </span>
            {score > 0 && <b key={score} class="board-points">+{score}{score === best && <span class="board-star"> ⭐</span>}</b>}
          </div>
        );
      })}
      </div>
      {!rows.length && <div class="muted">Henüz kimse yok.</div>}
    </div>
  );
}

// Yalnızca GM telefonunda: sürüklenebilir sağ/sol kenar menüsü.
// Yalnızca herkese açık durumu kullanır; gizli rol/seçim gösteremez.
import { useRef, useState } from 'preact/hooks';
import { THEME_NAMES } from '../theme';
import { GAME_NAMES, THEMES, type GameId } from '../types';
import type { ControlProps } from './controls';

const POS = 'ph.gmpos';
const GROUP_GAMES: GameId[] = ['know', 'ice_breaker', 'nhie', 'truth_or_dare', 'most_likely', 'vampire'];

export function GmMenu({ pub, me, send }: ControlProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ side: 'left' | 'right'; y: number }>(() =>
    JSON.parse(localStorage.getItem(POS) ?? '{"side":"right","y":40}'),
  );
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  if (!me.isGm) return null;

  const down = (e: PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) d.moved = true;
    if (!d.moved) return;
    setPos({
      side: e.clientX < innerWidth / 2 ? 'left' : 'right',
      y: Math.min(85, Math.max(8, (e.clientY / innerHeight) * 100)),
    });
  };
  const up = () => {
    if (drag.current && !drag.current.moved) setOpen(!open);
    else localStorage.setItem(POS, JSON.stringify(pos));
    drag.current = null;
  };

  return (
    <>
      <button
        class={`gm-tab ${pos.side}`}
        style={{ top: `${pos.y}%` }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
      >
        GM
      </button>
      {open && (
        <aside class={`gm-panel ${pos.side}`}>
          <div class="row">
            <b>GM menüsü</b>
            <button onClick={() => setOpen(false)}>✕</button>
          </div>
          {pub.game ? (
            <>
              <button class="primary" onClick={() => send('next')}>Sonraki ▶</button>
              <button onClick={() => send('end_game')}>Oyunu bitir</button>
            </>
          ) : pub.final ? (
            <>
              <button class="primary" onClick={() => send('final_next')}>Final: sonraki ▶</button>
              <button onClick={() => send('new_party')}>Yeni parti</button>
            </>
          ) : (
            <>
              {GROUP_GAMES.map((g) => (
                <button key={g} onClick={() => (send('start_game', g), setOpen(false))}>{GAME_NAMES[g]}</button>
              ))}
              <button class="primary" onClick={() => send('final_start')}>Partiyi bitir 🏆</button>
            </>
          )}
          <div class="muted">Tema</div>
          <div class="grid">
            {THEMES.map((t) => (
              <button key={t} class={pub.theme === t ? 'on' : ''} onClick={() => send('set_theme', t)}>
                {THEME_NAMES[t]}
              </button>
            ))}
          </div>
          <div class="muted">Oyuncular</div>
          {pub.players.filter((p) => p.id !== me.id).map((p) => (
            <div class="row between" key={p.id}>
              <span>{p.online ? '🟢' : '⚪'} {p.name}</span>
              <button onClick={() => confirm(`${p.name} çıkarılsın mı?`) && send('kick', p.id)}>Çıkar</button>
            </div>
          ))}
        </aside>
      )}
    </>
  );
}

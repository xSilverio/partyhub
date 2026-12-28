// Telefon orta alanı ve 1v1 penceresi.
import { useState } from 'preact/hooks';
import type { PrivateGame, PrivateView, PublicView } from '../engine/views';
import { GAME_NAMES } from '../types';
import { Countdown } from './countdown';

export interface ControlProps {
  pub: PublicView;
  me: PrivateView;
  send: (type: string, value?: string) => void;
}

function ActionPanel({ data, send }: { data: PrivateGame; send: ControlProps['send'] }) {
  const a = data.action;
  return (
    <>
      {data.info?.map((line) => <div class="card" key={line}>{line}</div>)}
      {a && (
        <div class="col">
          <b>{a.title}</b>
          <div class={a.options.length > 1 ? 'grid' : 'col'}>
            {a.options.map((o) => (
              <button
                key={o.value}
                class={`choice ${a.selected === o.value ? 'on' : ''}`}
                onClick={() => send(a.command, o.value)}
              >
                {o.icon && <span class="icon">{o.icon}</span>}
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

/** Rol varsayılan gizli: yan yana otururken ekrandan okunmasın. */
function RoleCard({ role }: { role: NonNullable<PrivateGame['role']> }) {
  const [shown, setShown] = useState(false);
  return (
    <button class="card role" onClick={() => setShown(!shown)}>
      {shown ? (
        <>
          <b>{role.name}</b>
          <div class="muted">{role.desc}</div>
          {role.info?.map((line) => <div key={line}>{line}</div>)}
        </>
      ) : (
        '🎭 Rolünü görmek için dokun'
      )}
    </button>
  );
}

export function Central({ pub, me, send }: ControlProps) {
  const g = pub.game;
  if (!g) {
    return (
      <>
        <p class="muted">Hoş geldin {me.name}. Oyun bekleniyor…</p>
        {pub.players.length > 0 && !pub.final && (
          <button onClick={() => send('start_game', 'ice_breaker')}>🧊 Ice Breaker başlat</button>
        )}
        {pub.final && <div class="card">Parti bitti! Toplam puanın: <b>{me.score}</b></div>}
      </>
    );
  }
  return (
    <>
      <div class="muted">{GAME_NAMES[g.id]}</div>
      {g.title && <h2>{g.title}</h2>}
      <Countdown deadline={g.deadline} />
      {me.game?.role && <RoleCard role={me.game.role} />}
      {g.prompt && <p class="prompt">{g.prompt}</p>}
      {me.game && <ActionPanel data={me.game} send={send} />}
      {g.reveal && (
        <div class="card">
          <b>{g.reveal.title}</b>
          {g.reveal.lines.map((l) => <div key={l.label}>{l.label}: {l.names.join(', ') || '—'}</div>)}
        </div>
      )}
      {g.id === 'ice_breaker' && <button class="primary" onClick={() => send('next')}>Sonraki soru ▶</button>}
      {g.id === 'truth_or_dare' && g.phase === 'result' && g.activeId === me.id && (
        <button class="primary" onClick={() => send('next')}>Sırayı ver ▶</button>
      )}
    </>
  );
}

export function DuelMenu({ pub, me, send, close }: ControlProps & { close: () => void }) {
  const busy = new Set(pub.duels.filter((d) => d.status !== 'done').flatMap((d) => [d.a, d.b]));
  const rivals = pub.players.filter((p) => p.id !== me.id);
  return (
    <>
      <h2>⚔️ 1v1</h2>
      {me.duel && <ActionPanel data={me.duel} send={send} />}
      {!busy.has(me.id) && (
        <div class="col">
          <div class="muted">Rakip seç</div>
          {rivals.map((p) => (
            <button key={p.id} disabled={busy.has(p.id)} onClick={() => (send('duel_challenge', p.id), close())}>
              {p.name}
            </button>
          ))}
          {!rivals.length && <div class="muted">Başka oyuncu yok.</div>}
        </div>
      )}
    </>
  );
}

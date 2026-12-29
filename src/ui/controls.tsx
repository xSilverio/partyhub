// Telefon orta alanı ve 1v1 penceresi.
import { EmojiIcon } from './scenes/PixelIcon';
import { useState } from 'preact/hooks';
import type { PrivateGame, PrivateView, PublicView } from '../engine/views';
import { FINAL_STEPS } from '../engine/final';
import { GAME_NAMES } from '../types';
import { Avatar } from './avatar';
import { Countdown } from './countdown';
import { Penalties } from './penalties';

export interface ControlProps {
  pub: PublicView;
  me: PrivateView;
  send: (type: string, value?: string) => void;
}

export function ActionPanel({ data, send }: { data: PrivateGame; send: ControlProps['send'] }) {
  const a = data.action;
  // Sunucu onayını beklemeden dokunulan şık işaretlenir; soru değişince sıfırlanır.
  const asked = a ? `${a.title}|${a.options.map((o) => o.value).join()}` : '';
  const [tapped, setTapped] = useState({ asked: '', value: '' });
  const mine = tapped.asked === asked ? tapped.value : '';
  return (
    <>
      {data.info?.map((line) => <div class="card" key={line}>{line}</div>)}
      {a && (
        <div class="col">
          <b>{a.title}</b>
          {a.input && (
            <form
              class="col"
              onSubmit={(e) => {
                e.preventDefault();
                const field = e.currentTarget.elements.namedItem('answer') as HTMLInputElement;
                if (field.value.trim()) send(a.command, field.value);
                field.value = '';
                field.blur();
              }}
            >
              <input name="answer" autocomplete="off" maxLength={a.input.max} placeholder={a.input.placeholder} />
              <button class="primary">Gönder ✔</button>
            </form>
          )}
          <div class={a.options.length > 1 ? 'grid' : 'col'}>
            {a.options.map((o) => (
              <button
                key={o.value}
                class={`choice ${(mine || a.selected) === o.value ? 'on' : ''}`}
                onClick={() => (setTapped({ asked, value: o.value }), send(a.command, o.value))}
              >
                <Avatar code={o.avatar} />
                {o.icon && <span class="icon"><EmojiIcon emoji={o.icon} /></span>}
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

/** İkili Ice Breaker: soru yalnızca bu iki telefonda. */
function IceCard({ me, send }: Pick<ControlProps, 'me' | 'send'>) {
  const ice = me.ice;
  if (!ice) return null;
  return (
    <div class="card col">
      <b>🧊 {ice.partner} ile Ice Breaker · {ice.round}. soru</b>
      <p class="prompt">{ice.question}</p>
      <div class="popup-actions">
        <button onClick={() => send('ice_end')}>Bitir</button>
        <button class="primary" onClick={() => send('ice_next', String(ice.round))}>Sonraki soru ▶</button>
      </div>
    </div>
  );
}

/** GM'in yan menüyü açmadan oyunu ilerletmesi için. Süresi sabit aşamalarda görünmez. */
function GmNext({ pub, me, send }: ControlProps) {
  const g = pub.game;
  if (!me.isGm) return null;
  if (!g) {
    if (!pub.final || pub.final.step >= FINAL_STEPS - 1) return null;
    return <button class="primary" onClick={() => send('final_next')}>Final: sonraki ▶</button>;
  }
  if (g.id === 'vampire' && (g.phase === 'night' || g.phase === 'verdict')) return null;
  // Sırası biten oyuncunun kendi düğmesi zaten var.
  if (g.id === 'truth_or_dare' && g.phase === 'result' && g.activeId === me.id) return null;
  const ends =
    (g.id === 'vampire' && g.phase === 'end') || (g.id === 'know' && g.phase === 'result') || (g.id === 'lookalike' && g.phase === 'reveal');
  const timed = g.id === 'taboo' || g.id === 'charades';
  const label = ends ? 'Oyunu bitir ▶' : timed && g.phase === 'ready' ? 'Sırayı atla ▶' : timed && g.phase === 'play' ? 'Turu bitir ▶' : g.id === 'truth_or_dare' && g.phase === 'perform' ? 'Pas say, sıradaki ▶' : g.id === 'truth_or_dare' && g.phase === 'choose' ? 'Sırayı atla ▶' : 'GM: sonraki ▶';
  return <button onClick={() => send('next')}>{label}</button>;
}

/** GM başlatana kadar herkes burada bekler. */
function WaitingRoom({ pub, me, send }: ControlProps) {
  const pending = pub.players.filter((p) => !p.avatar);
  const start = () => {
    if (!pending.length || confirm(`${pending.map((p) => p.name).join(', ')} henüz karakterini bitirmedi. Yine de başlatılsın mı?`)) send('start_party');
  };
  return (
    <>
      <div class="stack">
        <h2>Bekleme odası</h2>
        <p class="muted">{me.isGm ? 'Herkes hazır olunca oyunu başlat.' : 'GM oyunu başlatınca başlıyoruz.'}</p>
        <div class="waiting">
          {pub.players.map((p) => (
            <figure key={p.id}>
              <Avatar code={p.avatar} />
              <figcaption>{p.avatar ? '✅' : '✏️'} {p.name}{p.id === pub.gmId ? ' 👑' : ''}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      <div class="dock">
        {me.isGm && <button class="primary" onClick={start}>▶ Oyunu başlat</button>}
      </div>
    </>
  );
}

// Bilgi ortada (.stack), o an basılacak düğmeler altta, başparmağın yanında (.dock).
export function Central({ pub, me, send }: ControlProps) {
  const g = pub.game;
  const invite = me.iceInvite && <ActionPanel data={me.iceInvite} send={send} />;
  if (!pub.started) return <WaitingRoom pub={pub} me={me} send={send} />;
  if (!g) {
    return (
      <>
        <div class="stack">
          {!pub.final && <p class="muted">Hoş geldin {me.name}. Oyun bekleniyor…</p>}
          {!pub.final && !me.ice && !me.iceInvite && <p class="muted">Menüden birini seçip Ice Breaker ya da düello isteği gönderebilirsin.</p>}
          {!pub.final && <Penalties list={pub.penalties} mine={me.id} />}
          {pub.final && <div class="card">Parti bitti! Toplam puanın: <b>{me.score}</b></div>}
        </div>
        <div class="dock">
          {invite}
          <IceCard me={me} send={send} />
          <GmNext pub={pub} me={me} send={send} />
        </div>
      </>
    );
  }
  return (
    <>
      <div class="stack">
        <div class="muted">{GAME_NAMES[g.id]}</div>
        {g.title && <h2>{g.title}</h2>}
        <Countdown {...g} />
        {me.game?.role && <RoleCard role={me.game.role} />}
        {g.prompt && <p class="prompt">{g.prompt}</p>}
        {g.prompt && g.x !== undefined && <p class="muted">Puan ×{g.x}</p>}
        <Penalties list={pub.penalties} mine={me.id} />
        {g.reveal && (
          <div class="card">
            <b>{g.reveal.title}</b>
            {g.reveal.lines.map((l) => <div key={l.label}>{l.label}: {l.names.join(', ') || '—'}</div>)}
          </div>
        )}
      </div>
      <div class="dock">
        {me.game && <ActionPanel data={me.game} send={send} />}
        {g.id === 'truth_or_dare' && g.phase === 'result' && g.activeId === me.id && (
          <button class="primary" onClick={() => send('next')}>Sırayı ver ▶</button>
        )}
        {invite}
        <IceCard me={me} send={send} />
        <GmNext pub={pub} me={me} send={send} />
      </div>
    </>
  );
}

export function DuelMenu({ pub, me, send, close }: ControlProps & { close: () => void }) {
  // Cevap bekleyen istekler de meşgul sayılır.
  const busy = new Set(pub.duels.filter((d) => d.status !== 'done').flatMap((d) => [d.a, d.b]));
  const rivals = pub.players.filter((p) => p.id !== me.id);
  return (
    <>
      <h2>⚔️ Düello</h2>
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

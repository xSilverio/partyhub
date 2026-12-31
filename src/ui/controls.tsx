// Telefon orta alanı ve düello penceresi.
import { EmojiIcon } from './scenes/PixelIcon';
import { useState } from 'preact/hooks';
import { stepKey, type PrivateGame, type PrivateView, type PublicView } from '../engine/views';
import { FINAL_STEPS } from '../engine/final';
import { GAMES } from '../games';
import { GameCard } from './cards/body';
import { DuelCard, IceBreakerCard } from './cards/versus';
import { Avatar, Bust } from './avatar';
import { Penalties } from './penalties';
import { challenge, DUEL_DEFAULT, DuelSetup, Levels, People } from './pick';
import { Reflex } from './reflex';

export interface ControlProps {
  pub: PublicView;
  me: PrivateView;
  send: (type: string, value?: string) => void;
}

/** Düğme rengi: onaylayan yeşil, yasak kırmızı, Doğruluk ve Cesaret kartlarıyla aynı renkte. */
const TONES: Record<string, string> = { yes: 'go', ok: 'go', done: 'go', accept: 'go', taboo: 'ban', truth: 'truth', dare: 'dare' };
const toneFor = (o: { value: string; icon?: string }) => (o.icon ? TONES[o.value.split(':')[0]!] ?? '' : '');

/** `players` verilirse kişi şıkları yüzleriyle, karakter penceresindeki gibi kare kare durur. */
export function ActionPanel({ data, send, quiet, players }: { data: PrivateGame; send: ControlProps['send']; quiet?: boolean; players?: PublicView['players'] }) {
  const a = data.action;
  const face = (id: string) => players?.find((p) => p.id === id)?.avatar;
  const people = !!a && a.options.length > 1 && !a.options.some((o) => o.avatar) && a.options.some((o) => face(o.value));
  // Sunucu onayını beklemeden dokunulan şık işaretlenir; soru değişince sıfırlanır.
  const asked = a ? `${a.title}|${a.options.map((o) => o.value).join()}` : '';
  const [tapped, setTapped] = useState({ asked: '', value: '' });
  const mine = tapped.asked === asked ? tapped.value : '';
  return (
    <>
      {!quiet && data.info?.filter((line) => !data.team || !line.startsWith(data.team)).map((line) => <div class="card" key={line}>{line}</div>)}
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
          <div class={people ? 'pick-people' : a.options.length > 1 ? `grid ${a.options.length === 3 && a.options.every((o) => o.icon) ? 'three' : ''}` : 'col'}>
            {a.options.map((o) => (
              <button
                key={o.value}
                class={`choice ${toneFor(o)} ${(mine || a.selected) === o.value ? 'on' : ''}`}
                onClick={() => (setTapped({ asked, value: o.value }), send(a.command, o.value))}
              >
                <Bust code={o.avatar ?? (people ? face(o.value) : undefined)} size={people ? 1.5 : 2} />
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
    <IceBreakerCard ice={ice}>
      <div class="muted">Bu sohbetin zorluğu</div>
      <div class="ice-levels" role="group" aria-label="Bu sohbetin zorluğu">
        <Levels value={ice.difficulties} onPick={(d) => send('ice_difficulty', d)} />
      </div>
      <div class="popup-actions">
        <button onClick={() => send('ice_end')}>Bitir</button>
        <button class="primary" onClick={() => send('ice_next', String(ice.round))}>Sonraki soru ▶</button>
      </div>
    </IceBreakerCard>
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
  // Yürüyüş ve kısa notlar kendiliğinden geçer.
  if (g.id === 'estate' && (['move', 'note', 'luck'].includes(g.phase) || (g.activeId === me.id && g.phase !== 'end'))) return null;
  const ends =
    (g.id === 'estate' && g.phase === 'end') || (g.id === 'vampire' && g.phase === 'end') || (g.id === 'know' && g.phase === 'result') || (g.id === 'lookalike' && g.phase === 'reveal' && g.steps?.at === g.steps!.names.length - 1);
  const timed = g.id === 'taboo' || g.id === 'charades';
  const label = ends ? 'Oyunu bitir ▶' : g.id === 'estate' ? (g.phase === 'roll' ? 'Sırayı atla ▶' : g.phase === 'buy' ? 'Teklifi geç ▶' : 'Pas say ▶') : g.id === 'lookalike' && g.phase !== 'reveal' ? (g.phase === 'create' ? 'Süreyi bitir ▶' : 'Oylamayı bitir ▶') : timed && g.phase === 'ready' ? 'Sırayı atla ▶' : timed && g.phase === 'play' ? 'Turu bitir ▶' : g.id === 'truth_or_dare' && g.phase === 'perform' ? 'Pas say, sıradaki ▶' : g.id === 'truth_or_dare' && g.phase === 'choose' ? 'Sırayı atla ▶' : 'GM: sonraki ▶';
  return <button key={stepKey(g)} onClick={() => send('next', stepKey(g))}>{label}</button>;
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
          {!pub.final && !me.ice && !me.iceInvite && <p class="muted">Menüden birini seçip {GAMES.ice_breaker.name} ya da {GAMES.duel.name} isteği gönderebilirsin.</p>}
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
        <GameCard g={g} players={pub.players} me={me} />
        {me.game?.role && <RoleCard role={me.game.role} />}
        <Penalties list={pub.penalties} mine={me.id} />
        {/* Aynı Dalga'da takım listesi kartın içinde. */}
        {g.reveal && !(g.id === 'wavelength' && g.phase === 'write') && (
          <div class="card">
            <b>{g.reveal.title}</b>
            {g.reveal.lines.map((l) => <div key={l.label}>{l.label}: {l.names.join(', ') || '—'}</div>)}
          </div>
        )}
      </div>
      <div class="dock">
        {/* Bu iki oyunda bilgi satırını kartın kendisi gösterir. */}
        {me.game && <ActionPanel data={me.game} players={pub.players} send={send} quiet={g.id === 'taboo' || g.id === 'charades'} />}
        {g.id === 'truth_or_dare' && g.phase === 'result' && g.activeId === me.id && (
          <button class="primary" onClick={() => send('next', stepKey(g))}>Sırayı ver ▶</button>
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
  const [setup, setSetup] = useState(DUEL_DEFAULT);
  return (
    <>
      <DuelCard pub={pub} me={me}>
        {me.duel?.reflex ? <Reflex key={me.duel.reflex.key} data={me.duel.reflex} send={send} /> : me.duel && <ActionPanel data={me.duel} send={send} />}
      </DuelCard>
      {!busy.has(me.id) && (
        <div class="col">
          <DuelSetup value={setup} onChange={setSetup} />
          <div class="muted">Rakip seç, istek hemen gider</div>
          <People list={rivals} disabled={(id) => busy.has(id)} onPick={(id) => (send('duel_challenge', challenge(id, setup)), close())} />
          {!rivals.length && <div class="muted">Başka oyuncu yok.</div>}
        </div>
      )}
    </>
  );
}

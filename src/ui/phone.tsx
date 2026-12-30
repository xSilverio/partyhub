// Telefon kabuğu: üst düello menüsü, ara zorluk bandı, orta alan, popup, alt Jukebox çekmecesi.
import { GAMES, infoOf } from '../games';
import { useEffect, useState } from 'preact/hooks';
import type { Transport } from '../net/transport';
import { stepKey, type PrivateView, type PublicView } from '../engine/views';
import { applyTheme, currentTheme } from '../theme';
import { GAME_NAMES, MAX_PLAYERS, type ScoreKey } from '../types';
import { Bust, Creator } from './avatar';
import { usePhoneClient } from './client';
import { ActionPanel, Central, DuelMenu } from './controls';
import { DuelScene } from './duel-scene';
import { SideMenu } from './gm';
import { Levels } from './pick';
import { JukeboxDrawer } from './jukebox';
import { NowBar } from './now-bar';
import { FINAL_STEPS } from '../engine/final';
import { HowTo } from './how';
import { saveMemory } from './memory';
import { ReactionBar } from './reactions';
import { PixelBg } from './scenes/PixelBg';
import { PERKS } from '../perks';
import { useWakeLock } from './wake';

export function Phone(props: { transport: Transport<PublicView, PrivateView>; room: string; slot: string }) {
  const client = usePhoneClient(props.transport, props.slot);
  const { session, pub, me, send } = client;
  const [code, setCode] = useState(props.room || session?.code || '');
  const [name, setName] = useState(session?.name ?? '');
  const [popup, setPopup] = useState<'duel' | 'invite' | 'leave' | 'summary' | null>(null);
  const [drawer, setDrawer] = useState(false);
  useWakeLock();
  // Sıra gelince telefon titrer. Bilgi görenler de titrer: sessiz kalan telefon rol ya da cevap ele vermesin.
  const turn =
    me?.game?.action || me?.game?.info || me?.duel?.action || me?.duel?.reflex || me?.iceInvite?.action || me?.ice
      ? [pub?.game?.id, pub?.game?.round, pub?.game?.phase, pub?.game?.title, me?.duel?.action?.title, me?.duel?.reflex?.key, me?.iceInvite?.action?.title, me?.ice?.partner, me?.ice?.round].join('|')
      : '';
  useEffect(() => {
    if (!turn) return;
    navigator.vibrate?.(180);
    // Kısa telefonda cevap düğmeleri ekranın altında kalmasın.
    const timer = setTimeout(() => document.querySelector('.dock .choice, .dock form, .dock .prompt')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 250);
    return () => clearTimeout(timer);
  }, [turn]);
  // Karakter ekranı: ilk girişte kendiliğinden, sonra lobideki düğmeyle açılır.
  const [editing, setEditing] = useState<boolean | null>(null);

  // Yeni QR/bağlantı başka bir odayı gösteriyorsa eski odaya otomatik dönülmez.
  const [handledRoom, setHandledRoom] = useState('');
  const moved = !!props.room && !!session && props.room !== session.code && handledRoom !== props.room;
  useEffect(() => {
    if (props.room) setCode(props.room);
  }, [props.room]);

  useEffect(() => {
    if (pub) applyTheme(pub.theme);
  }, [pub?.theme]);

  // Partiden çıkınca açık pencere kapanır; yoksa geri katılınca "Partiden ayrıl" yeniden karşılar.
  const inParty = !!session;
  useEffect(() => {
    if (!inParty) setPopup(null);
  }, [inParty]);

  // Skor penceresi bir süre sonra kendiliğinden kapanır.
  useEffect(() => {
    if (popup !== 'summary') return;
    const timer = setTimeout(() => setPopup((p) => (p === 'summary' ? null : p)), 15000);
    return () => clearTimeout(timer);
  }, [popup, pub?.summary?.seq]);
  // Oyun sonu skoru telefonda bir kez açılır.
  const seq = pub?.summary?.seq;
  useEffect(() => {
    // Yalnızca o oyunda yer alan oyuncuya gösterilir.
    if (!seq || !pub!.summary!.rows.some((r) => r.id === me?.id)) return;
    const key = `ph.seen.${pub!.code}.${props.slot}`;
    if (localStorage.getItem(key) !== String(seq)) {
      localStorage.setItem(key, String(seq));
      setPopup('summary');
    }
  }, [seq, me?.id]);

  // Gelen/süren isteklerde düello penceresi öne gelir.
  const duelAction = me?.duel?.reflex?.key ?? me?.duel?.action?.title;
  useEffect(() => {
    if (duelAction) setPopup('duel');
  }, [duelAction]);
  // Ice Breaker isteği de öne gelir; cevaplanınca ya da geri çekilince pencere kapanır.
  const iceInvite = me?.iceInvite?.action?.title;
  useEffect(() => {
    if (iceInvite) setPopup('invite');
    else setPopup((open) => (open === 'invite' ? null : open));
  }, [iceInvite]);

  if (!session || moved || !pub || !me) {
    const full = !!session && !me && (pub?.players.length ?? 0) >= MAX_PLAYERS;
    return (
      <main class="join col">
        <PixelBg theme={pub?.theme ?? currentTheme()} fixed />
        <h1>Party Hub</h1>
        {(client.trouble || client.message) && <div class="card">{client.trouble || client.message}</div>}
        {full && <div class="card">Parti dolu ({MAX_PLAYERS} oyuncu).</div>}
        {session && !moved ? (
          <>
            <p class="muted">{session.code} odasına bağlanılıyor…</p>
            <button onClick={client.cancel}>Vazgeç</button>
          </>
        ) : (
          <form
            class="col"
            onSubmit={(e) => {
              e.preventDefault();
              if (!code.trim() || !name.trim()) return;
              setHandledRoom(props.room);
              client.join(code.trim().toUpperCase(), name.trim());
            }}
          >
            <input placeholder="Oda kodu" value={code} maxLength={8} onInput={(e) => setCode(e.currentTarget.value)} />
            <input placeholder="Adın" value={name} maxLength={20} onInput={(e) => setName(e.currentTarget.value)} />
            <button class="primary">Katıl</button>
            {moved && (
              <button type="button" onClick={() => setHandledRoom(props.room)}>Eski odaya dön ({session!.code})</button>
            )}
          </form>
        )}
      </main>
    );
  }

  const mine = pub.summary?.rows.find((r) => r.id === me.id);
  const controls = { pub, me, send };
  // Oyun sürerken ekran kendiliğinden araya girmez.
  const creating = !pub.game && !pub.final && (editing ?? !me.avatar);
  // Tipe Bak!'ta herkes bu oyuna özel bir karakteri süreye karşı yapar; Tıpkısının Aynısı'nda yalnızca karakteri olmayanlar.
  const racing = pub.game?.id === 'lookalike' && pub.game.phase === 'create' && !pub.game.answered?.includes(me.id) ? pub.game : null;
  const bg = pub.final ? 'final' : (pub.game?.id ?? (me.ice ? 'ice_breaker' : me.duel ? 'duel' : undefined));
  return (
    <div class={`phone ${pub.jukebox.now ? 'playing' : ''}`}>
      <PixelBg theme={pub.theme} game={bg} fixed />
      <DuelScene pub={pub} me={me} />
      <header class="topbar">
        <button onClick={() => setPopup('leave')}>Ayrıl</button>
        <b>{me.name}</b>
        {pub.started ? <button onClick={() => setPopup('duel')}>{GAMES.duel.icon} {GAMES.duel.short}</button> : <span />}
      </header>
      {/* Grup oyunu yokken sohbet edenin zorluğu sohbet kartındadır; iki ayrı zorluk sırası karışmasın. */}
      <nav class="band" aria-label={pub.game ? 'Bu oyunun zorluğu' : 'Zorluk'} hidden={!pub.started || (!pub.game && !!me.ice)}>
        <Levels value={pub.difficulties} disabled={!me.isGm} onPick={(d) => send('toggle_difficulty', d)} />
      </nav>
      <main class={`central ${me.game?.card && (me.game.action?.options.length ?? 0) <= 2 ? 'thumb' : ''}`}>
        {client.trouble && <div class="card trouble" role="status">{client.trouble}</div>}
        {client.message && <div class="card">{client.message}</div>}
        {pub.notice && <div class="card">{pub.notice}</div>}
        {racing ? (
          <>
            <Creator key="race" me={me} send={send} race={racing} />
            {me.isGm && <button onClick={() => send('next', stepKey(pub.game!))}>Süreyi bitir ▶</button>}
          </>
        ) : creating ? (
          <Creator me={me} send={send} done={() => setEditing(false)} />
        ) : (
          <>
            {!pub.game && !pub.final && !me.ice && (
              <div class="row nowrap card">
                <Bust code={me.avatar} />
                <span class="grow">{me.perk ? `${PERKS[me.perk].icon} ${PERKS[me.perk].name}` : 'Avantaj seçilmedi'}</span>
                <button onClick={() => setEditing(true)}>✏️ Karakterim</button>
              </div>
            )}
            {/* Kelime kartı açıkken ekranda yalnızca kart ve düğmeler kalır. */}
            {(pub.game || me.ice) && !me.game?.card && <HowTo game={pub.game?.id ?? 'ice_breaker'} mode={pub.game?.mode} open={false} />}
            <Central {...controls} />
            {pub.final && pub.final.step >= FINAL_STEPS - 1 && (
              <button class="primary" onClick={() => void saveMemory(pub)}>📸 Gece hatırasını kaydet</button>
            )}
            {(pub.game || pub.final) && !me.game?.card && <ReactionBar send={send} />}
          </>
        )}
      </main>

      {popup && (popup !== 'summary' || pub.summary) && (
        <div class="overlay" onClick={(e) => e.target === e.currentTarget && setPopup(null)}>
          <div class="card col popup">
            {popup === 'duel' && <DuelMenu {...controls} close={() => setPopup(null)} />}
            {popup === 'invite' && me.iceInvite && <ActionPanel data={me.iceInvite} send={send} />}
            {popup === 'summary' && pub.summary && (
              <>
                <h2>{infoOf(pub.summary.game, pub.summary.mode).name} bitti</h2>
                <div class="big">+{mine?.points ?? 0}</div>
                <p>Toplam puanın: <b>{me.score}</b></p>
              </>
            )}
            {popup === 'leave' && (
              <>
                <h2>Partiden ayrıl</h2>
                <p>Skorun: <b>{me.score}</b></p>
                {Object.entries(me.breakdown).map(([k, v]) => (
                  <div class="row between" key={k}><span>{GAME_NAMES[k as ScoreKey]}</span><b>{v}</b></div>
                ))}
                <button onClick={() => (client.cancel(), setCode(''), setPopup(null))}>Başka partiye geç (skorun kalır)</button>
              </>
            )}
            <div class="popup-actions">
              <button onClick={() => setPopup(null)}>Kapat</button>
              {popup === 'leave' && <button class="primary" onClick={() => void client.leave()}>Ayrıl</button>}
            </div>
          </div>
        </div>
      )}

      <section class={`drawer ${drawer ? 'open' : ''}`} hidden={!pub.started}>
        <button class="drawer-handle" onClick={() => setDrawer(!drawer)}>
          🎵 Jukebox {drawer ? '▼' : '▲'}
        </button>
        <div class="drawer-body"><JukeboxDrawer {...controls} /></div>
        {pub.jukebox.now && <NowBar now={pub.jukebox.now} />}
      </section>
      <SideMenu {...controls} />
    </div>
  );
}

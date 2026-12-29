// TV kabuğu: 2/3 ana sahne + 1/3 durum sütunu (Bilgisayar/Tablet seçici Ayarlar içinde).
import { ReactionRain } from './reactions';
import QRCode from 'qrcode';
import { useEffect, useRef, useState } from 'preact/hooks';
import { startHost, type Host } from '../engine/host';
import type { Transport } from '../net/transport';
import type { PrivateView, PublicView } from '../engine/views';
import { logout as spotifyLogout } from '../jukebox/spotify';
import { applyTheme, currentTheme, THEME_NAMES } from '../theme';
import { DIFFICULTIES, DIFFICULTY_NAMES, THEMES } from '../types';
import { useAutoScroll } from './auto-scroll';
import { useWakeLock } from './wake';
import { Avatar } from './avatar';
import { NowBar } from './now-bar';
import { PixelBg } from './scenes/PixelBg';
import { GameIntro, introEnabled, setIntroEnabled } from './scenes/intro';
import { VolumeControl } from './scenes/VolumeControl';
import { Stage } from './stage';
import { TextSizeControl, useTextSize } from './text-size';
import { TvExtras } from './tv-extras';

type Device = 'computer' | 'tablet';

export function Tv({ transport, slot, code }: { transport: Transport<PublicView, PrivateView>; slot: string; code: string }) {
  const host = useRef<Host | null>(null);
  const [view, setView] = useState<PublicView | null>(null);
  const [device, setDevice] = useState<Device>(() => (localStorage.getItem('ph.device') as Device) ?? 'computer');
  const [qr, setQr] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [error, setError] = useState('');
  const scroller = useAutoScroll<HTMLDivElement>();
  const [textSize, setTextSize] = useTextSize();
  useWakeLock();

  useEffect(() => {
    let last = '';
    // Spotify dönüşü aynı partiye gelsin.
    sessionStorage.setItem('ph.lastParty', code);
    const h = startHost(
      transport,
      code,
      (v) => {
        const s = JSON.stringify(v);
        if (s !== last) (last = s), setView(v);
      },
      setError,
      (next) => location.replace(`#/tv?oda=${next}${slot ? `&p=${slot}` : ''}`),
    );
    host.current = h;
    setHasKey(!!h.aiKey.get());
    return () => h.stop();
  }, [transport]);

  useEffect(() => {
    if (view) applyTheme(view.theme);
  }, [view?.theme]);

  const joinUrl = view ? `${location.origin}${location.pathname}#/phone?room=${view.code}${slot ? `&p=${slot}` : ''}` : '';
  useEffect(() => {
    if (joinUrl) void QRCode.toDataURL(joinUrl, { margin: 1, width: 320 }).then(setQr);
  }, [joinUrl]);

  if (!view) {
    return (
      <main class="join">
        <PixelBg theme={currentTheme()} fixed />
        <p>Oda kuruluyor…</p>
        {error && <p class="card">{error}</p>}
      </main>
    );
  }
  const h = host.current!;
  const pickDevice = (d: Device) => (localStorage.setItem('ph.device', d), setDevice(d));

  return (
    <div class={`tv ${device} ${view.jukebox.now ? 'playing' : ''}`} style={{ '--ts': textSize / 100 }}>
      <PixelBg theme={view.theme} class="lobby-art" />
      <section class={`stage ${view.game || view.final ? '' : 'idle'}`}>
        <ReactionRain events={view.reactions} />
        {(view.game || view.final) && <PixelBg theme={view.theme} game={view.final ? 'final' : view.game!.id} />}
        <div class="stage-scroll" ref={scroller}>
          <Stage view={view} />
        </div>
      </section>
      <aside class="status">
        <VolumeControl />
        <TextSizeControl size={textSize} change={setTextSize} />
        {error && <div class="card">⚠️ {error}</div>}
        <div class="card center">
          <div class="muted">Oda kodu</div>
          <div class="code">{view.code}</div>
          {qr && <img class="qr" src={qr} alt="Katılım QR kodu" />}
          <a class="muted link" href={joinUrl} target="_blank">Katılım bağlantısı</a>
          {transport.kind === 'local' && <p class="muted">Yerel mod: telefonlar yalnızca bu tarayıcıdaki sekmeler.</p>}
        </div>
        <div class="card players">
          <div class="muted">Oyuncular · {view.difficulties.map((d) => DIFFICULTY_NAMES[d]).join(' + ')}</div>
          {view.players.map((p) => (
            <div class="player-line" key={p.id}>{p.online ? '🟢' : '⚪'} <Avatar code={p.avatar} size={0.5} /> {p.name}{p.id === view.gmId ? ' 👑' : ''}</div>
          ))}
          {!view.players.length && <div class="muted">Henüz kimse yok.</div>}
        </div>
        <details class="card">
          <summary>Ayarlar</summary>
          <div class="col">
            <select value={view.theme} onChange={(e) => h.command('set_theme', e.currentTarget.value)}>
              {THEMES.map((t) => <option key={t} value={t}>{THEME_NAMES[t]}</option>)}
            </select>
            <div class="muted">Bu ekran</div>
            <div class="row">
              {(['computer', 'tablet'] as const).map((d) => (
                <button key={d} class={device === d ? 'on' : ''} aria-pressed={device === d} onClick={() => pickDevice(d)}>
                  {d === 'computer' ? '🖥️ Bilgisayar' : '📱 Tablet'}
                </button>
              ))}
            </div>
            <div class="muted">Zorluk (birden fazla seçilebilir)</div>
            <div class="row">
              {DIFFICULTIES.map((d) => (
                <button key={d} class={view.difficulties.includes(d) ? 'on' : ''} aria-pressed={view.difficulties.includes(d)} onClick={() => h.command('toggle_difficulty', d)}>
                  {DIFFICULTY_NAMES[d]}
                </button>
              ))}
            </div>
            <label class="row">
              <input type="checkbox" defaultChecked={introEnabled()} onChange={(e) => setIntroEnabled(e.currentTarget.checked)} />
              Giriş animasyonları
            </label>
            <input
              type="password"
              autocomplete="off"
              placeholder={hasKey ? 'Gemini anahtarı kayıtlı' : 'Gemini API anahtarı (isteğe bağlı)'}
              onChange={(e) => {
                h.aiKey.set(e.currentTarget.value);
                e.currentTarget.value = '';
                setHasKey(!!h.aiKey.get());
              }}
            />
            <button
              onClick={() => {
                if (!confirm('Bu parti silinsin mi?')) return;
                if (h.reset()) spotifyLogout();
                location.hash = `#/tv${slot ? `?p=${slot}` : ''}`;
              }}
            >
              Partiyi sıfırla
            </button>
          </div>
        </details>
        <TvExtras view={view} host={h} />
        <nav class="row status-nav">
          <a class="link" href="#/"><button>← Ana sayfa</button></a>
          <a class="link" href={`#/tv${slot ? `?p=${slot}` : ''}`}><button>📋 Partiler / yeni parti</button></a>
        </nav>
      </aside>
      <GameIntro view={view} />
      {view.jukebox.now && <NowBar now={view.jukebox.now} />}
    </div>
  );
}

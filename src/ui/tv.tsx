// TV kabuğu: 2/3 ana sahne + 1/3 durum sütunu (Bilgisayar/Tablet seçici Ayarlar içinde).
import { ReactionRain } from './reactions';
import QRCode from 'qrcode';
import { useEffect, useRef, useState } from 'preact/hooks';
import { startHost, type Host } from '../engine/host';
import type { Transport } from '../net/transport';
import type { PrivateView, PublicView } from '../engine/views';
import { logout as spotifyLogout } from '../jukebox/spotify';
import { applyTheme, currentTheme, THEME_NAMES } from '../theme';
import { THEMES } from '../types';
import { Levels } from './pick';
import { useAutoScroll } from './auto-scroll';
import { useWakeLock } from './wake';
import { useTvScale } from './tv-scale';
import { NowBar } from './now-bar';
import { PixelBg } from './scenes/PixelBg';
import { GameIntro } from './scenes/intro';
import { VolumeControl } from './scenes/VolumeControl';
import { Stage } from './stage';
import { TextSizeControl } from './text-size';
import { useTvPrefs } from './tv-prefs';
import { TvExtras } from './tv-extras';
import { Board } from './board';
import { EstateStage } from './estate/stage';
import { Flow } from './flow';
import { deviceReduces, playsAnyway, setPlaysAnyway } from './motion';

export function Tv({ transport, slot, code }: { transport: Transport<PublicView, PrivateView>; slot: string; code: string }) {
  const host = useRef<Host | null>(null);
  const [view, setView] = useState<PublicView | null>(null);
  const [qr, setQr] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [error, setError] = useState('');
  const scroller = useAutoScroll<HTMLDivElement>();
  const prefs = useTvPrefs(view?.tv, (type, value) => host.current?.command(type, value));
  useWakeLock();
  const scale = useTvScale();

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
    if (joinUrl) void QRCode.toDataURL(joinUrl, { margin: 1, width: 640 }).then(setQr);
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
  // İlk kurulumda (ve partide kimse kalmayınca) karekod ortada durur; sonra yalnızca GM açarsa sağda görünür.
  const hero = !view.game && !view.final && (!view.started || !view.players.length);
  const join = { qr, url: joinUrl, local: transport.kind === 'local' };
  // Parti başlayınca kurulum ayarları gizlenir; GM panelinden geri açılabilir.
  // Bağlı oyuncu kalmadıysa da açılır ki ekran menüsüz kilitlenmesin.
  const setup = !view.started || view.tvSettings || !view.players.some((p) => p.online);
  const device = prefs.device;
  // Tahta oyunu ekranın tamamını kaplar; sağ sütun yalnızca karekod ya da ayar istenince üstte açılır.
  const full = !!view.game?.estate && !view.final;

  return (
    <div class={`tv ${device} ${view.jukebox.now && !full ? 'playing' : ''} ${full ? `full ${setup || view.qr ? 'open' : ''}` : ''}`} style={{ '--ts': prefs.text / 100, ...scale }}>
      {!full && <PixelBg theme={view.theme} class="lobby-art" calm={!!(view.game || view.final)} />}
      {full ? <EstateStage view={view} /> : <section class={`stage ${view.game || view.final ? '' : 'idle'}`}>
        <ReactionRain events={view.reactions} />
        {(view.game || view.final) && <PixelBg theme={view.theme} game={view.final ? 'final' : view.game!.id} />}
        <div class="stage-scroll" ref={scroller}>
          <Stage view={view} join={hero ? join : undefined} />
        </div>
        {/* Sonuç açılınca şerit incelir, yer sonuca kalır. */}
        <Flow view={view} hidden={hero || !!view.final} compact={!!view.game?.reveal} />
      </section>}
      <aside class="status">
        {error && <div class="card">⚠️ {error}</div>}
        {!hero && view.qr && (
          <div class="card center">
            <div class="muted">Oda kodu</div>
            <div class="code">{view.code}</div>
            {qr && <img class="qr" src={qr} alt="Katılım QR kodu" />}
            <a class="muted link" href={joinUrl} target="_blank">Katılım bağlantısı</a>
          </div>
        )}
        <Board view={view} />
        {!hero && !view.qr && <div class="card center room-line">Oda kodu <b>{view.code}</b></div>}
        {setup && (
        <>
        <VolumeControl level={prefs.volume} change={(n) => prefs.set('volume', n)} />
        <TextSizeControl size={prefs.text} change={(n) => prefs.set('text', n)} />
        <details class="card">
          <summary>Ayarlar</summary>
          <div class="col">
            <select value={view.theme} onChange={(e) => h.command('set_theme', e.currentTarget.value)}>
              {THEMES.map((t) => <option key={t} value={t}>{THEME_NAMES[t]}</option>)}
            </select>
            <div class="muted">Bu ekran</div>
            <div class="row">
              {(['computer', 'tablet'] as const).map((d) => (
                <button key={d} class={device === d ? 'on' : ''} aria-pressed={device === d} onClick={() => prefs.set('device', d)}>
                  {d === 'computer' ? '🖥️ Bilgisayar' : '📱 Tablet'}
                </button>
              ))}
            </div>
            <div class="muted">{view.game ? 'Bu oyunun zorluğu' : 'Zorluk'} (birden fazla seçilebilir)</div>
            <div class="row">
              <Levels value={view.difficulties} onPick={(d) => h.command('toggle_difficulty', d)} />
            </div>
            <label class="row">
              <input type="checkbox" checked={prefs.intro} onChange={(e) => prefs.set('intro', e.currentTarget.checked)} />
              Giriş animasyonları
            </label>
            {prefs.intro && deviceReduces() && (
              <label class="row">
                <input type="checkbox" checked={playsAnyway()} onChange={(e) => setPlaysAnyway(e.currentTarget.checked)} />
                Bu cihazda animasyonlar kapalı; yine de oynat
              </label>
            )}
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
        </>
        )}
        <TvExtras view={view} host={h} setup={setup} />
        {setup && (
        <nav class="row status-nav">
          <a class="link" href="#/"><button>← Ana sayfa</button></a>
          <a class="link" href={`#/tv${slot ? `?p=${slot}` : ''}`}><button>📋 Partiler / yeni parti</button></a>
        </nav>
        )}
      </aside>
      <GameIntro view={view} />
      {view.jukebox.now && !full && <NowBar now={view.jukebox.now} />}
    </div>
  );
}

// Sürüklenebilir sağ/sol kenar menüsü: herkese "Ana menü", GM'e ayrıca "GM" bölümü.
// Yalnızca herkese açık durumu kullanır; gizli rol/seçim gösteremez.
import { GAMES, infoOf } from '../games';
import { useRef, useState } from 'preact/hooks';
import { MATCH_MODES } from '../engine/iceMatch';
import { PENALTY_MODES } from '../engine/penalty';
import { TIMERS, type TimerId } from '../engine/times';
import { THEME_NAMES } from '../theme';
import { GAME_NAMES, THEMES, type GameId } from '../types';
import type { ControlProps } from './controls';

const POS = 'ph.gmpos';
/** Tıpkısının Aynısı iki oynanışıyla listenin başında ayrıca durur. */
const GROUP_GAMES: GameId[] = ['whowrote', 'know', 'nhie', 'truth_or_dare', 'most_likely', 'vampire', 'taboo', 'wavelength', 'charades', 'twotruths'];

/** Ana ekranın ayarları; TV kendi değerlerini `pub.tv` ile bildirir. */
function TvSection({ pub, send }: Pick<ControlProps, 'pub' | 'send'>) {
  const { volume = 70, text = 100, device = 'computer', intro = true } = pub.tv;
  const set = (value: string) => send('tv_set', value);
  return (
    <>
      <div class="muted">Ana ekran (TV)</div>
      <div class="row between nowrap">
        <span class="grow">Sahne sesi %{volume}</span>
        <button aria-label="TV sesini kıs" disabled={volume <= 0} onClick={() => set(`volume:${Math.max(0, volume - 10)}`)}>−</button>
        <button aria-label="TV sesini aç" disabled={volume >= 100} onClick={() => set(`volume:${Math.min(100, volume + 10)}`)}>+</button>
      </div>
      <div class="row between nowrap">
        <span class="grow">Yazı boyutu %{text}</span>
        <button aria-label="TV yazılarını küçült" disabled={text <= 80} onClick={() => set(`text:${Math.max(80, text - 10)}`)}>A−</button>
        <button aria-label="TV yazılarını büyüt" disabled={text >= 180} onClick={() => set(`text:${Math.min(180, text + 10)}`)}>A+</button>
      </div>
      <div class="grid">
        <button class={device === 'computer' ? 'on' : ''} onClick={() => set('device:computer')}>🖥️ Bilgisayar</button>
        <button class={device === 'tablet' ? 'on' : ''} onClick={() => set('device:tablet')}>📱 Tablet</button>
      </div>
      <button class={intro ? 'on' : ''} aria-pressed={intro} onClick={() => set(`intro:${intro ? 'off' : 'on'}`)}>
        Giriş animasyonları: {intro ? 'açık' : 'kapalı'}
      </button>
      {pub.started && (
        <button class={pub.tvSettings ? 'on' : ''} aria-pressed={pub.tvSettings} onClick={() => send('toggle_tv_settings')}>
          ⚙️ {pub.tvSettings ? 'TV kurulum ayarlarını gizle' : 'TV kurulum ayarlarını göster'}
        </button>
      )}
    </>
  );
}

export function SideMenu({ pub, me, send }: ControlProps) {
  const [open, setOpen] = useState(false);
  const start = (game: string) => (send('start_game', game), setOpen(false));
  const [pos, setPos] = useState<{ side: 'left' | 'right'; y: number }>(() =>
    JSON.parse(localStorage.getItem(POS) ?? '{"side":"right","y":40}'),
  );
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const others = pub.players.filter((p) => p.id !== me.id);
  const inIce = new Set(pub.ices.flatMap((s) => [s.a, s.b]));
  const inDuel = new Set(pub.duels.filter((d) => d.status !== 'done').flatMap((d) => [d.a, d.b]));
  const invite = (type: string, id: string) => (send(type, id), setOpen(false));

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
        {me.isGm ? 'GM' : 'Menü'}
      </button>
      {open && (
        <aside class={`gm-panel ${pos.side}`}>
          <div class="row between panel-head">
            <b>Ana menü</b>
            <button aria-label="Menüyü kapat" onClick={() => setOpen(false)}>✕</button>
          </div>
          {!pub.final && pub.started && (
            <>
              <div class="muted">İkili oyun isteği: {GAMES.ice_breaker.icon} {GAMES.ice_breaker.short} · {GAMES.duel.icon} {GAMES.duel.short}</div>
              {others.map((p) => (
                <div class="row between nowrap" key={p.id}>
                  <span class="grow">{p.name}</span>
                  <button aria-label={`${p.name} kişisine ${GAMES.ice_breaker.short} isteği`} disabled={inIce.has(me.id) || inIce.has(p.id)} onClick={() => invite('ice_start', p.id)}>🧊</button>
                  <button aria-label={`${p.name} kişisine düello isteği`} disabled={inDuel.has(me.id) || inDuel.has(p.id)} onClick={() => invite('duel_challenge', p.id)}>⚔️</button>
                </div>
              ))}
              {!others.length && <div class="muted">Başka oyuncu yok.</div>}
              {inIce.has(me.id) && <button onClick={() => send('ice_end')}>{GAMES.ice_breaker.short} sohbetini bitir</button>}
              {!inIce.has(me.id) && !!others.length && (
                <>
                  <div class="muted">🧊 Beni eşleştir</div>
                  <div class="col">
                    {Object.entries(MATCH_MODES).map(([mode, label]) => (
                      <button key={mode} onClick={() => invite('ice_match', mode)}>{label}</button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
          {me.isGm && (
          <>
          <h3 class="menu-head">GM</h3>
          {pub.started && !pub.final && !!others.length && (
            <>
              <div class="muted">🧊 Herkesi eşleştir (süren ikililer yenilenir)</div>
              <div class="col">
                {Object.entries(MATCH_MODES).map(([mode, label]) => (
                  <button key={mode} onClick={() => (!pub.ices.length || confirm(`Süren ${GAMES.ice_breaker.short} ikilileri bitip yeniden eşleştirilsin mi?`)) && invite('ice_match_all', mode)}>{label}</button>
                ))}
                {!!pub.ices.length && <button onClick={() => send('ice_end_all')}>Tüm ikilileri bitir</button>}
              </div>
            </>
          )}
          {/* İleri götüren düğme sağda, bitiren solda. */}
          {!pub.started ? (
            <button class="primary" onClick={() => (send('start_party'), setOpen(false))}>▶ Oyunu başlat</button>
          ) : pub.game ? (
            <>
              <button class={pub.game.paused ? 'on' : ''} onClick={() => send('toggle_pause')}>
                {pub.game.paused ? '▶ Süreyi sürdür' : '⏸ Süreyi durdur'}
              </button>
              <div class="grid">
                <button onClick={() => confirm('Oyun bitirilsin mi?') && send('end_game')}>Oyunu bitir</button>
                <button class="primary" onClick={() => send('next')}>Sonraki ▶</button>
              </div>
            </>
          ) : pub.final ? (
            <div class="grid">
              <button onClick={() => confirm('Skorlar ve olaylar silinip yeni parti başlasın mı?') && send('new_party')}>Yeni parti</button>
              <button class="primary" onClick={() => send('final_next')}>Final: sonraki ▶</button>
            </div>
          ) : (
            <>
              <div class="grid">
                <button onClick={() => start('lookalike')}>{GAME_NAMES.lookalike}<small class="game-hint">en benzeyen kazanır</small></button>
                <button onClick={() => start('lookalike:funny')}>{infoOf('lookalike', 'funny').name}<small class="game-hint">en komik karakter kazanır</small></button>
                {GROUP_GAMES.map((g) => (
                  <button key={g} onClick={() => start(g)}>{GAME_NAMES[g]}</button>
                ))}
              </div>
              <button class="primary" onClick={() => confirm('Parti bitirilip finale geçilsin mi?') && send('final_start')}>Partiyi bitir 🏆</button>
            </>
          )}
          <button class={pub.qr ? 'on' : ''} aria-pressed={pub.qr} onClick={() => (send('toggle_qr'), setOpen(false))}>
            📱 {pub.qr ? 'Karekodu gizle' : 'Karekodu TV\'de göster'}
          </button>
          {me.undo && (
            <button onClick={() => confirm(`Şu puanlar geri alınsın mı?\n${me.undo}`) && send('undo_points')}>↩️ Son puanı geri al: {me.undo}</button>
          )}
          <label class="row between nowrap">
            <span class="grow">Cezalar</span>
            <select value={pub.penaltyMode} onChange={(e) => send('set_penalty', e.currentTarget.value)}>
              {Object.entries(PENALTY_MODES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          <div class="muted">Süreler (sıradaki turdan itibaren)</div>
          {(Object.keys(TIMERS) as TimerId[]).map((t) => (
            <label class="row between nowrap" key={t}>
              <span class="grow">{TIMERS[t].label}</span>
              <select value={String(pub.times[t])} onChange={(e) => send('set_time', `${t}:${e.currentTarget.value}`)}>
                {TIMERS[t].choices.map((s) => <option key={s} value={String(s)}>{s} sn</option>)}
              </select>
            </label>
          ))}
          <TvSection pub={pub} send={send} />
          <div class="muted">Tema</div>
          <div class="grid">
            {THEMES.map((t) => (
              <button key={t} class={pub.theme === t ? 'on' : ''} onClick={() => send('set_theme', t)}>
                {THEME_NAMES[t]}
              </button>
            ))}
          </div>
          <div class="muted">Oyuncular</div>
          {others.map((p) => (
            <div class="row between nowrap" key={p.id}>
              <span class="grow">{p.online ? '🟢' : '⚪'} {p.name}</span>
              <button onClick={() => confirm(`GM yetkisi ${p.name} kişisine devredilsin mi?`) && send('transfer_gm', p.id)}>👑 Devret</button>
              <button onClick={() => confirm(`${p.name} çıkarılsın mı?`) && send('kick', p.id)}>Çıkar</button>
            </div>
          ))}
          </>
          )}
        </aside>
      )}
    </>
  );
}

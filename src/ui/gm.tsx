// Sürüklenebilir sağ/sol kenar menüsü: herkese ikili oyunlar, GM'e ayrıca oyun, ayar, TV ve kişi sekmeleri.
// Yalnızca herkese açık durumu kullanır; gizli rol/seçim gösteremez.
import { GAMES, infoOf, type GameMode } from '../games';
import { useRef, useState } from 'preact/hooks';
import { MATCH_MODES } from '../engine/iceMatch';
import { PENALTY_MODES } from '../penalties';
import { TIMERS, type TimerId } from '../engine/times';
import { THEME_NAMES } from '../theme';
import { THEMES, type GameId } from '../types';
import { stepKey, type PublicGame } from '../engine/views';
import type { ControlProps } from './controls';
import { challenge, Chips, DUEL_DEFAULT, DuelSetup, Levels, People, Tabs } from './pick';
import { EmojiIcon } from './scenes/PixelIcon';

const POS = 'ph.gmpos';
/** Tıpkısının Aynısı iki oynanışıyla listenin başında ayrıca durur. */
const GROUP_GAMES: GameId[] = ['estate', 'whowrote', 'know', 'nhie', 'truth_or_dare', 'most_likely', 'vampire', 'taboo', 'wavelength', 'charades', 'twotruths'];

type Tab = 'game' | 'pairs' | 'rules' | 'tv' | 'people';
const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'game', icon: '🎮', label: 'Oyun' },
  { id: 'pairs', icon: '⚔️', label: 'İkili' },
  { id: 'rules', icon: '⏱️', label: 'Ayar' },
  { id: 'tv', icon: '📺', label: 'TV' },
  { id: 'people', icon: '👥', label: 'Kişi' },
];
/** TV'de ara bir değer seçiliyse o da listede görünür. */
const steps = (list: number[], now: number): [number, string][] => [...new Set([...list, now])].sort((a, b) => a - b).map((n) => [n, `%${n}`]);

/** Ana ekranın ayarları; TV kendi değerlerini `pub.tv` ile bildirir. */
function TvSection({ pub, send }: Pick<ControlProps, 'pub' | 'send'>) {
  const { volume = 70, text = 100, device = 'computer', intro = true } = pub.tv;
  const set = (value: string) => send('tv_set', value);
  return (
    <>
      <Chips label="Sahne sesi" list={steps([0, 30, 50, 70, 100], volume)} value={volume} onPick={(v) => set(`volume:${v}`)} />
      <Chips label="Yazı boyutu" list={steps([80, 100, 120, 140, 160, 180], text)} value={text} onPick={(v) => set(`text:${v}`)} />
      <Chips label="Ekran" list={[['computer', '🖥️ Bilgisayar'], ['tablet', '📱 Tablet']]} value={device} onPick={(v) => set(`device:${v}`)} />
      <Chips label="Giriş animasyonları" list={[['on', 'Açık'], ['off', 'Kapalı']]} value={intro ? 'on' : 'off'} onPick={(v) => set(`intro:${v}`)} />
      {pub.started && <Chips label="TV kurulum ayarları" list={[['on', 'Görünsün'], ['off', 'Gizli']]} value={pub.tvSettings ? 'on' : 'off'} onPick={() => send('toggle_tv_settings')} />}
    </>
  );
}

const ASK_LABEL = { open: 'Soruyu oyuncular sorsun', queued: 'Sıradaki soru oyunculardan', asking: 'Soruyu oyuncular soruyor' };
/** Soru havuzdan gelmesin, oyuncular sorsun. Sıraya alınmışsa ikinci basış vazgeçirir. */
const AskButton = ({ g, onAsk }: { g: PublicGame; onAsk: () => void }) => (
  <button
    class={g.ask === 'open' ? '' : 'on'}
    disabled={g.ask === 'asking'}
    onClick={() => (g.ask !== 'open' || !g.answered?.length || confirm('Verilen cevaplar silinip soruyu oyuncular sorsun mu?')) && onAsk()}
  >
    🗣️ {ASK_LABEL[g.ask!]}
  </button>
);

/** Cezaların türü ve oyunlardan ayrı zorluğu; bütün oyunlara işler. */
function PenaltySection({ pub, send }: Pick<ControlProps, 'pub' | 'send'>) {
  return (
    <>
      <h3 class="menu-head">Cezalar</h3>
      <Chips label="Ceza türü" list={Object.entries(PENALTY_MODES)} value={pub.penaltyMode as string} onPick={(v) => send('set_penalty', v)} />
      <div class="pick-row" role="group" aria-label="Ceza zorluğu">
        <div class="muted">Ceza zorluğu (bütün oyunlarda)</div>
        <div class="pick-chips"><Levels value={pub.penaltyLevels} onPick={(d) => send('toggle_penalty_level', d)} /></div>
      </div>
      {pub.penaltyLevels.includes('extreme') && (
        <Chips label="Ekstremde cinsel görevler" list={[['on', 'Çıksın'], ['off', 'Çıkmasın']]} value={pub.penaltySpicy ? 'on' : 'off'} onPick={() => send('toggle_penalty_spicy')} />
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
  const [picked, setTab] = useState<Tab>('game');
  const [target, setTarget] = useState('');
  const [duel, setDuel] = useState(DUEL_DEFAULT);
  /** Düello ayarları yalnızca o istek hazırlanırken görünür. */
  const [dueling, setDueling] = useState(false);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const others = pub.players.filter((p) => p.id !== me.id);
  const inIce = new Set(pub.ices.flatMap((s) => [s.a, s.b]));
  const inDuel = new Set(pub.duels.filter((d) => d.status !== 'done').flatMap((d) => [d.a, d.b]));
  const invite = (type: string, id: string) => (send(type, id), setOpen(false), setDueling(false));

  const pairing = pub.started && !pub.final;
  // Yetkisi olmayan yalnızca ikili oyunları görür.
  const tab: Tab = me.isGm ? picked : 'pairs';
  const rivalName = others.find((p) => p.id === target)?.name;
  const rival = rivalName === undefined ? '' : target;
  const modes = (go: (mode: string) => void) => (
    <div class="col">{Object.entries(MATCH_MODES).map(([mode, label]) => <button key={mode} onClick={() => go(mode)}>{label}</button>)}</div>
  );
  const tile = (id: GameId, mode?: GameMode, hint?: string) => {
    const { name, icon } = infoOf(id, mode);
    return (
      <button key={id + (mode ?? '')} onClick={() => start(mode ? `${id}:${mode}` : id)}>
        <span class="icon"><EmojiIcon emoji={icon} /></span>{name}{hint && <small class="game-hint">{hint}</small>}
      </button>
    );
  };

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
          <div class="panel-head col">
            <div class="row between">
              <b>{me.isGm ? 'GM menüsü' : 'Ana menü'}</b>
              <button aria-label="Menüyü kapat" onClick={() => setOpen(false)}>✕</button>
            </div>
            {me.isGm && <Tabs list={TABS} value={tab} onPick={setTab} />}
          </div>
          {tab === 'pairs' && (pairing ? (
            <>
              <div class="muted">Birini seç, sonra oyunu seç.</div>
              <People list={others} value={rival} onPick={setTarget} />
              {!others.length && <div class="muted">Başka oyuncu yok.</div>}
              {dueling && rival && !inDuel.has(me.id) && !inDuel.has(rival) ? (
                <div class="col">
                  <DuelSetup value={duel} onChange={setDuel} />
                  <button class="primary" onClick={() => invite('duel_challenge', challenge(rival, duel))}>{GAMES.duel.icon} İsteği gönder</button>
                  <button onClick={() => setDueling(false)}>Geri</button>
                </div>
              ) : !!others.length && (
                <div class="grid">
                  <button class="primary" disabled={!rival || inIce.has(me.id) || inIce.has(rival)} onClick={() => invite('ice_start', rival)}>{GAMES.ice_breaker.icon} {GAMES.ice_breaker.short}</button>
                  <button class="primary" disabled={!rival || inDuel.has(me.id) || inDuel.has(rival)} onClick={() => setDueling(true)}>{GAMES.duel.icon} {GAMES.duel.short}</button>
                </div>
              )}
              {inIce.has(me.id) && <button onClick={() => send('ice_end')}>{GAMES.ice_breaker.short} sohbetini bitir</button>}
              {!inIce.has(me.id) && !!others.length && (
                <>
                  <h3 class="menu-head">🧊 Beni eşleştir</h3>
                  {modes((mode) => invite('ice_match', mode))}
                </>
              )}
              {me.isGm && !!others.length && (
                <>
                  <h3 class="menu-head">🧊 Herkesi eşleştir</h3>
                  <div class="muted">Süren ikililer yenilenir.</div>
                  {modes((mode) => (!pub.ices.length || confirm(`Süren ${GAMES.ice_breaker.short} ikilileri bitip yeniden eşleştirilsin mi?`)) && invite('ice_match_all', mode))}
                  {!!pub.ices.length && <button onClick={() => send('ice_end_all')}>Tüm ikilileri bitir</button>}
                </>
              )}
            </>
          ) : (
            <div class="muted">{pub.final ? 'Parti finalde.' : 'İkili oyunlar parti başlayınca açılır.'}</div>
          ))}
          {tab === 'game' && (
            <>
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
                    <button class="primary" onClick={() => send('next', stepKey(pub.game!))}>Sonraki ▶</button>
                  </div>
                  {pub.game.ask && <AskButton g={pub.game} onAsk={() => (send('players_ask', stepKey(pub.game!)), setOpen(false))} />}
                </>
              ) : pub.final ? (
                <div class="grid">
                  <button onClick={() => confirm('Skorlar ve olaylar silinip yeni parti başlasın mı?') && send('new_party')}>Yeni parti</button>
                  <button class="primary" onClick={() => send('final_next')}>Final: sonraki ▶</button>
                </div>
              ) : (
                <>
                  <div class="pick-games">
                    {tile('lookalike', undefined, 'en benzeyen kazanır')}
                    {tile('lookalike', 'funny', 'en komik kazanır')}
                    {GROUP_GAMES.map((g) => tile(g))}
                  </div>
                  <button class="primary" onClick={() => confirm('Parti bitirilip finale geçilsin mi?') && send('final_start')}>Partiyi bitir 🏆</button>
                </>
              )}
              {me.undo && (
                <button onClick={() => confirm(`Şu puanlar geri alınsın mı?\n${me.undo}`) && send('undo_points')}>↩️ Son puanı geri al: {me.undo}</button>
              )}
            </>
          )}
          {tab === 'rules' && (
            <>
              <PenaltySection pub={pub} send={send} />
              <h3 class="menu-head">Süreler</h3>
              <div class="muted">Sıradaki turdan itibaren geçerli.</div>
              {(Object.keys(TIMERS) as TimerId[]).map((t) => (
                <Chips key={t} label={TIMERS[t].label} list={TIMERS[t].choices.map((s) => [s, `${s} sn`])} value={pub.times[t]} onPick={(s) => send('set_time', `${t}:${s}`)} />
              ))}
              <h3 class="menu-head">Görünüm</h3>
              <Chips label="Tema" list={THEMES.map((t) => [t, THEME_NAMES[t]])} value={pub.theme} onPick={(t) => send('set_theme', t)} />
            </>
          )}
          {tab === 'tv' && (
            <>
              <button class={pub.qr ? 'on' : ''} aria-pressed={pub.qr} onClick={() => (send('toggle_qr'), setOpen(false))}>
                📱 {pub.qr ? 'Karekodu gizle' : 'Karekodu TV\'de göster'}
              </button>
              <TvSection pub={pub} send={send} />
            </>
          )}
          {tab === 'people' && (
            <>
              <People list={others} value={rival} onPick={setTarget} mark={(p) => (p.online ? '🟢 ' : '⚪ ')} />
              {!others.length && <div class="muted">Başka oyuncu yok.</div>}
              {!!others.length && (
                <div class="grid">
                  <button disabled={!rival} onClick={() => confirm(`${rivalName} çıkarılsın mı?`) && send('kick', rival)}>Çıkar</button>
                  <button disabled={!rival} onClick={() => confirm(`GM yetkisi ${rivalName} kişisine devredilsin mi?`) && send('transfer_gm', rival)}>👑 GM yap</button>
                </div>
              )}
            </>
          )}
        </aside>
      )}
    </>
  );
}

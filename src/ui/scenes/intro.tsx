// TV'de oyun başlarken tam ekran pixel art giriş ve geçiş sahnesi. Tıklayınca atlanır.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { PublicView } from '../../engine/views';
import type { ScoreKey, ThemeId } from '../../types';
import type { SceneKey } from './pixel';
import { PixelStage } from './PixelStage';
import { preloadSounds } from './sfx';

const KEY = 'ph.intro';
// Varsayılan açık: TV bir gösteri ekranı; istemeyen Ayarlar'dan kapatır.
/** Açılış sahnesi olmayan oyunlar. */
const hasScene = (game: ScoreKey): game is SceneKey => !(['lookalike', 'whowrote', 'taboo', 'wavelength', 'charades'] as ScoreKey[]).includes(game);

export const introEnabled = () => localStorage.getItem(KEY) !== 'off';
export const setIntroEnabled = (on: boolean) => localStorage.setItem(KEY, on ? 'on' : 'off');

export function GameIntro({ view }: { view: PublicView }) {
  const game = view.game?.id ?? null;
  // İlk görünümde oyun zaten sürüyorsa (TV yenilendi) sahne tekrar oynamaz.
  const previous = useRef(game);
  useEffect(preloadSounds, []);
  const [playing, setPlaying] = useState<{ game: SceneKey; theme: ThemeId; run: number } | null>(null);
  // Her oyunun giriş sahnesi yok.
  const play = (next: ScoreKey) => hasScene(next) && introEnabled() && setPlaying((p) => ({ game: next, theme: view.theme, run: (p?.run ?? 0) + 1 }));

  useEffect(() => {
    if (game === previous.current) return;
    previous.current = game;
    if (game) play(game);
    else setPlaying(null);
  }, [game]);

  // Yeni bir Ice Breaker ikilisi ya da 1v1: yalnızca grup oyunu yokken duyurulur.
  // Yalnızca kabul edilmiş davetler sayılır.
  useNewcomers(view.ices.filter((s) => !s.pending).map((s) => s.id), () => !game && play('ice_breaker'));
  useNewcomers(view.duels.filter((d) => d.status === 'picking').map((d) => d.id), () => !game && play('duel'));

  if (!playing) return null;
  return <PixelStage key={playing.run} game={playing.game} theme={playing.theme} onDone={() => setPlaying(null)} />;
}

/** Listede ilk kez görülen bir kimlik olduğunda `onNew` çağrılır. */
function useNewcomers(ids: string[], onNew: () => void) {
  const seen = useRef(ids);
  useEffect(() => {
    const fresh = ids.some((id) => !seen.current.includes(id));
    seen.current = ids;
    if (fresh) onNew();
  }, [ids.join()]);
}

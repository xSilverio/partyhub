// TV'de oyun başlarken tam ekran giriş sahnesi. Tıklayınca atlanır.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { PublicView } from '../../engine/views';
import type { GameId, ThemeId } from '../../types';
import { BottleScene } from './bottle';
import { IceScene } from './ice';
import { MostLikelyScene } from './mostlikely';
import { NhieScene } from './nhie';
import { SCENE_MS, type SceneProps } from './themed';
import { VampireScene } from './vampire';
import './scenes.css';

export const SCENES: Partial<Record<GameId, (props: SceneProps) => preact.JSX.Element>> = {
  ice_breaker: IceScene,
  truth_or_dare: BottleScene,
  nhie: NhieScene,
  most_likely: MostLikelyScene,
  vampire: VampireScene,
};

const KEY = 'ph.intro';
// Varsayılan açık: TV bir gösteri ekranı; istemeyen Ayarlar'dan kapatır.
export const introEnabled = () => localStorage.getItem(KEY) !== 'off';
export const setIntroEnabled = (on: boolean) => localStorage.setItem(KEY, on ? 'on' : 'off');

export function GameIntro({ view }: { view: PublicView }) {
  const game = view.game?.id ?? null;
  // İlk görünümde oyun zaten sürüyorsa (TV yenilendi) sahne tekrar oynamaz.
  const previous = useRef(game);
  const [playing, setPlaying] = useState<{ game: GameId; theme: ThemeId } | null>(null);

  useEffect(() => {
    if (game === previous.current) return;
    previous.current = game;
    setPlaying(game && SCENES[game] && introEnabled() ? { game, theme: view.theme } : null);
  }, [game]);

  // Yeni bir Ice Breaker ikilisi: yalnızca grup oyunu yokken duyurulur.
  // Yalnızca kabul edilmiş ikililer duyurulur.
  const ids = view.ices.filter((s) => !s.pending).map((s) => s.id);
  const seen = useRef(ids);
  useEffect(() => {
    const fresh = ids.some((id) => !seen.current.includes(id));
    seen.current = ids;
    if (fresh && !game && introEnabled()) setPlaying({ game: 'ice_breaker', theme: view.theme });
  }, [ids.join()]);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setPlaying(null), SCENE_MS);
    return () => clearTimeout(t);
  }, [playing]);

  const Scene = playing && SCENES[playing.game];
  if (!playing || !Scene) return null;
  return (
    <div onClick={() => setPlaying(null)}>
      <Scene theme={playing.theme} />
    </div>
  );
}

// TV'de oyun başlarken tam ekran giriş sahnesi. Tıklayınca atlanır.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { PublicView } from '../../engine/views';
import type { GameId, ThemeId } from '../../types';
import { BottleChristmas } from './bottle-christmas';
import { IceChristmas } from './ice-christmas';
import { MostLikelyChristmas } from './mostlikely-christmas';
import { NhieChristmas } from './nhie-christmas';
import { VampireChristmas } from './vampire-christmas';
import { SCENE_MS } from './xmas';

/** Hazır sahneler; olmayan oyun/tema doğrudan sahneye geçer. */
export const SCENES: Partial<Record<ThemeId, Partial<Record<GameId, () => preact.JSX.Element>>>> = {
  christmas: {
    ice_breaker: IceChristmas,
    truth_or_dare: BottleChristmas,
    nhie: NhieChristmas,
    most_likely: MostLikelyChristmas,
    vampire: VampireChristmas,
  },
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
    setPlaying(game && SCENES[view.theme]?.[game] && introEnabled() ? { game, theme: view.theme } : null);
  }, [game]);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setPlaying(null), SCENE_MS);
    return () => clearTimeout(t);
  }, [playing]);

  const Scene = playing && SCENES[playing.theme]?.[playing.game];
  if (!Scene) return null;
  return (
    <div onClick={() => setPlaying(null)}>
      <Scene />
    </div>
  );
}

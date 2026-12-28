// TV'de oyun başlarken tam ekran giriş sahnesi. Tıklayınca atlanır.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { PublicView } from '../../engine/views';
import type { GameId, ThemeId } from '../../types';
import { ICE_DURATION_MS, IceChristmas } from './ice-christmas';

/** Hazır sahneler; olmayan oyun/tema doğrudan sahneye geçer. */
export const SCENES: Partial<Record<GameId, Partial<Record<ThemeId, { Scene: typeof IceChristmas; ms: number }>>>> = {
  ice_breaker: { christmas: { Scene: IceChristmas, ms: ICE_DURATION_MS } },
};

const KEY = 'ph.intro';
// Varsayılan açık: TV bir gösteri ekranı; istemeyen Ayarlar'dan kapatır.
export const introEnabled = () => localStorage.getItem(KEY) !== 'off';
export const setIntroEnabled = (on: boolean) => localStorage.setItem(KEY, on ? 'on' : 'off');

export function GameIntro({ view }: { view: PublicView }) {
  const game = view.game?.id ?? null;
  // İlk görünümde oyun zaten sürüyorsa (TV yenilendi) sahne tekrar oynamaz.
  const previous = useRef(game);
  const [playing, setPlaying] = useState<{ game: GameId; theme: ThemeId; prompt: string } | null>(null);

  useEffect(() => {
    if (game === previous.current) return;
    previous.current = game;
    setPlaying(game && SCENES[game]?.[view.theme] && introEnabled() ? { game, theme: view.theme, prompt: view.game?.prompt ?? '' } : null);
  }, [game]);

  const scene = playing && SCENES[playing.game]?.[playing.theme];
  useEffect(() => {
    if (!scene) return;
    const t = setTimeout(() => setPlaying(null), scene.ms);
    return () => clearTimeout(t);
  }, [playing]);

  if (!scene) return null;
  return (
    <div onClick={() => setPlaying(null)}>
      <scene.Scene prompt={playing.prompt} />
    </div>
  );
}

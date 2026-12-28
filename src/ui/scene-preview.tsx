// Sahne önizlemesi: #/sahne — oyun kurmadan animasyonu tekrar tekrar izlemek için.
import { useEffect, useState } from 'preact/hooks';
import { GAME_NAMES, type GameId } from '../types';
import { SCENES } from './scenes/intro';
import { SCENE_MS } from './scenes/xmas';

export function ScenePreview() {
  const scenes = SCENES.christmas!;
  const [shown, setShown] = useState<{ game: GameId; run: number } | null>(null);
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(null), SCENE_MS);
    return () => clearTimeout(t);
  }, [shown]);
  const Scene = shown && scenes[shown.game];
  return (
    <main class="join col">
      <h1>Sahne önizleme</h1>
      <p class="muted">Yılbaşı teması</p>
      {(Object.keys(scenes) as GameId[]).map((game) => (
        <button key={game} class="primary" data-game={game} onClick={() => setShown({ game, run: (shown?.run ?? 0) + 1 })}>
          {GAME_NAMES[game]} ▶
        </button>
      ))}
      {Scene && (
        <div key={shown.run} class="scene-preview" onClick={() => setShown(null)}>
          <Scene />
        </div>
      )}
    </main>
  );
}

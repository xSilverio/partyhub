// Sahne önizlemesi: #/sahne — oyun kurmadan animasyonu ve lobiyi izlemek için.
import { useEffect, useState } from 'preact/hooks';
import { applyTheme, THEME_NAMES } from '../theme';
import { GAME_NAMES, THEMES, type GameId, type ThemeId } from '../types';
import { LobbyArt } from './scenes/backdrop';
import { SCENES } from './scenes/intro';
import { SCENE_MS } from './scenes/themed';

export function ScenePreview() {
  const [theme, setTheme] = useState<ThemeId>('christmas');
  const [shown, setShown] = useState<{ game: GameId; run: number } | null>(null);
  useEffect(() => applyTheme(theme), [theme]);
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(null), SCENE_MS);
    return () => clearTimeout(t);
  }, [shown]);
  const Scene = shown && SCENES[shown.game];
  return (
    <main class="join col">
      <h1>Sahne önizleme</h1>
      <div class="grid">
        {THEMES.map((t) => (
          <button key={t} data-theme-id={t} class={t === theme ? 'on' : ''} onClick={() => setTheme(t)}>{THEME_NAMES[t]}</button>
        ))}
      </div>
      <p class="muted">Lobi arka planı</p>
      <section class="stage preview-lobby">
        <LobbyArt theme={theme} />
        <div class="stage-inner lobby-text">
          <div class="lobby-panel"><h1>Party Hub</h1></div>
        </div>
      </section>
      <p class="muted">Giriş sahneleri</p>
      {(Object.keys(SCENES) as GameId[]).map((game) => (
        <button key={game} class="primary" data-game={game} onClick={() => setShown({ game, run: (shown?.run ?? 0) + 1 })}>
          {GAME_NAMES[game]} ▶
        </button>
      ))}
      {Scene && (
        <div key={shown.run} class="scene-preview" onClick={() => setShown(null)}>
          <Scene theme={theme} />
        </div>
      )}
    </main>
  );
}

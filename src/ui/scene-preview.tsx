// Sahne önizlemesi: #/sahne — oyun kurmadan animasyonu ve lobiyi izlemek için.
import { useEffect, useState } from 'preact/hooks';
import { applyTheme, THEME_NAMES } from '../theme';
import { GAME_NAMES, THEMES, type GameId, type ThemeId } from '../types';
import { LobbyArt } from './scenes/backdrop';
import { SCENES } from './scenes/intro';
import { SceneBg, type BgGame } from './scenes/scene-bg';
import { SCENE_MS } from './scenes/themed';

const BACKGROUNDS: BgGame[] = ['ice_breaker', 'truth_or_dare', 'nhie', 'most_likely', 'vampire', 'know', 'duel', 'final'];

export function ScenePreview() {
  const [bg, setBg] = useState<BgGame>('ice_breaker');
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
      <p class="muted">Oyun arka planları</p>
      <div class="grid">
        {BACKGROUNDS.map((g) => (
          <button key={g} data-bg={g} class={g === bg ? 'on' : ''} onClick={() => setBg(g)}>{g === 'final' ? 'Final' : GAME_NAMES[g]}</button>
        ))}
      </div>
      <section class="preview-phone">
        <SceneBg theme={theme} game={bg} />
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

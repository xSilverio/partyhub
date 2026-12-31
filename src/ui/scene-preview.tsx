// Sahne önizlemesi: #/sahne — oyun kurmadan animasyonu ve lobiyi izlemek için.
import { useEffect, useState } from 'preact/hooks';
import { applyTheme, THEME_NAMES } from '../theme';
import type { SceneKey } from './scenes/pixel';
import { infoOf, type GameMode } from '../games';
import { GAME_NAMES, THEMES, type ThemeId } from '../types';
import { SCENES } from './scenes/pixel';
import { PixelStage } from './scenes/PixelStage';
import { PixelBg, type BgGame } from './scenes/PixelBg';

const BACKGROUNDS: BgGame[] = ['ice_breaker', 'truth_or_dare', 'nhie', 'most_likely', 'vampire', 'know', 'duel', 'lookalike', 'whowrote', 'taboo', 'wavelength', 'charades', 'twotruths', 'estate', 'final'];

export function ScenePreview() {
  const [bg, setBg] = useState<BgGame>('ice_breaker');
  const [theme, setTheme] = useState<ThemeId>('christmas');
  const [shown, setShown] = useState<{ game: SceneKey; mode?: GameMode; run: number } | null>(null);
  useEffect(() => applyTheme(theme), [theme]);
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
        <PixelBg theme={theme} class="lobby-art" />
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
        <PixelBg theme={theme} game={bg} />
      </section>
      <p class="muted">Giriş sahneleri</p>
      {(Object.keys(SCENES) as SceneKey[]).map((game) => (
        <button key={game} class="primary" data-game={game} onClick={() => setShown({ game, run: (shown?.run ?? 0) + 1 })}>
          {GAME_NAMES[game]} ▶
        </button>
      ))}
      <button class="primary" data-game="funny" onClick={() => setShown({ game: 'lookalike', mode: 'funny', run: (shown?.run ?? 0) + 1 })}>
        {infoOf('lookalike', 'funny').name} ▶
      </button>
      {shown && <PixelStage key={shown.run} game={shown.game} mode={shown.mode} theme={theme} onDone={() => setShown(null)} />}
    </main>
  );
}

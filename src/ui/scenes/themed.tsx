// Sahnelerin ortak çerçevesi: tema dekoru, parçacıklar ve oyun adı.
import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import { GAME_NAMES, type GameId, type ThemeId } from '../../types';
import { Backdrop, Particles } from './backdrop';
import { SKINS } from './skins';

export const SCENE_MS = 5200;

export interface SceneProps {
  theme: ThemeId;
}

interface Props extends SceneProps {
  game: GameId;
  className: string;
  /** Başlığın arkasında kalan sahne nesneleri. */
  children: ComponentChildren;
  /** Başlığın da üstüne çıkan katman (ekranı kaplayan geçişler). */
  over?: ComponentChildren;
}

export function ThemedScene({ theme, game, className, children, over }: Props) {
  const title = GAME_NAMES[game];
  const { font } = SKINS[theme];
  useEffect(() => void document.fonts?.load(`100px "${font}"`, title).catch(() => {}), []);
  // Eater ve Cinzel geniş harflidir; başlık 4:3 ekrana da sığsın.
  const size = Math.min(140, Math.round((theme === 'christmas' || theme === 'neon' ? 2400 : 1800) / title.length));
  // 4:3 ekranda görünen genişlik 1200 birimdir; uzun başlık sıkıştırılır.
  const fit = title.length > 18 ? { textLength: 1100, lengthAdjust: 'spacingAndGlyphs' } : {};
  return (
    <div class={`scene bg-${theme} ${className}`}>
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <Backdrop theme={theme} />
        {children}
        <text {...fit} x="800" y="220" text-anchor="middle" class="scene-title" style={{ fontSize: `${size}px` }}>
          {title}
        </text>
        {over}
      </svg>
      <Particles theme={theme} />
    </div>
  );
}

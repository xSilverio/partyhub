// Yılbaşı sahnelerinin ortak dekoru: gök, kar, ışık zinciri, çamlar ve oyun adı.
import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import { GAME_NAMES, type GameId } from '../../types';
import './scenes.css';

export const SCENE_MS = 5200;

/** Tohumlu, tekrarlanabilir dağılım (0..1). */
export const spread = (i: number, m: number) => ((i * 73 + 19) % m) / m;

export function Tree({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-14" y="0" width="28" height="40" fill="#3b2414" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(0 ${-i * 62})`}>
          <path d="M-105 8 L0 -100 L105 8 Z" fill={['#0f4a2c', '#13593a', '#176744'][i]} />
          <path d="M-42 -57 L0 -100 L42 -57 L22 -62 L8 -50 L-10 -64 L-24 -52 Z" fill="#f4fbff" />
        </g>
      ))}
    </g>
  );
}

interface Props {
  game: GameId;
  className: string;
  /** Başlığın arkasında kalan sahne nesneleri. */
  children: ComponentChildren;
  /** Başlığın da üstüne çıkan katman (ekranı kaplayan geçişler). */
  over?: ComponentChildren;
}

export function XmasScene({ game, className, children, over }: Props) {
  const title = GAME_NAMES[game];
  useEffect(() => void document.fonts?.load('100px "Berkshire Swash"', title).catch(() => {}), []);
  return (
    <div class={`scene xmas ${className}`}>
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <circle cx="240" cy="190" r="70" fill="#fff3c4" class="moon" />
        <path d="M0 700 Q300 610 640 700 T1600 660 V900 H0 Z" fill="#bcd7ea" />
        <path d="M0 770 Q420 700 860 775 T1600 750 V900 H0 Z" fill="#eef7ff" />

        <path d="M0 40 Q200 130 400 50 T800 50 T1200 50 T1600 50" fill="none" stroke="#1c3d2c" stroke-width="5" />
        {Array.from({ length: 24 }, (_, i) => {
          const y = 66 + Math.round(Math.sin((i / 6) * Math.PI) ** 2 * 30);
          return <circle key={i} class="bulb" cx={34 + i * 67} cy={y} r="13" fill={['#ff4d5a', '#ffd166', '#4ade80', '#60a5fa'][i % 4]} style={{ animationDelay: `${(i % 4) * 0.18}s` }} />;
        })}

        {children}

        <text x="800" y="220" text-anchor="middle" class="scene-title" style={{ fontSize: `${Math.min(140, Math.round(2400 / title.length))}px` }}>
          {title}
        </text>
        {over}
      </svg>

      <div class="snow" aria-hidden="true">
        {Array.from({ length: 70 }, (_, i) => (
          <i
            key={i}
            style={{
              left: `${spread(i, 101) * 100}%`,
              width: `${4 + spread(i, 13) * 8}px`,
              height: `${4 + spread(i, 13) * 8}px`,
              animationDuration: `${3 + spread(i, 29) * 4}s`,
              animationDelay: `-${spread(i, 47) * 7}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

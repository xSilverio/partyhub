// En Çok Kim girişi: süs toplarının üstünde spot gezer ve birinde kilitlenir.
import { SKINS } from './skins';
import { ThemedScene, type SceneProps } from './themed';

const BALL_X = [380, 590, 800, 1010, 1220];
/** Spotun kilitlendiği top. */
const WINNER = 2;

export function MostLikelyScene({ theme }: SceneProps) {
  const { balls } = SKINS[theme];
  return (
    <ThemedScene theme={theme} game="most_likely" className="scene-ml">
      <g class="searchlight">
        <path d="M775 250 H825 L930 660 H670 Z" fill="#fff6c9" opacity=".35" />
        <circle cx="800" cy="540" r="135" fill="#fff6c9" opacity=".35" />
      </g>
      {BALL_X.map((x, i) => (
        <g key={i} class={`ball ${i === WINNER ? 'winner' : ''}`} style={{ animationDelay: i === WINNER ? undefined : `${i * 0.12}s` }}>
          <path d={`M${x} 100 V460`} stroke="#d6c28a" stroke-width="4" />
          <rect x={x - 20} y="446" width="40" height="24" rx="6" fill="#ffd166" />
          <circle cx={x} cy="545" r="85" fill={balls[i]} />
          <ellipse cx={x - 30} cy="515" rx="18" ry="28" fill="#fff" opacity=".45" transform={`rotate(35 ${x - 30} 515)`} />
          <text x={x} y="578" text-anchor="middle" class="ball-mark">?</text>
        </g>
      ))}
      <g class="crown">
        <path d="M730 450 L715 360 L765 400 L800 335 L835 400 L885 360 L870 450 Z" fill="#ffd166" stroke="#8a5a00" stroke-width="6" stroke-linejoin="round" />
      </g>
    </ThemedScene>
  );
}

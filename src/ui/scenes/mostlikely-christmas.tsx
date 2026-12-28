// En Çok Kim girişi: süs toplarının üstünde spot gezer ve birinde kilitlenir.
import { Tree, XmasScene } from './xmas';

const BALLS = [
  { x: 380, color: '#c81e3a' },
  { x: 590, color: '#2563eb' },
  { x: 800, color: '#16a34a' },
  { x: 1010, color: '#9333ea' },
  { x: 1220, color: '#ea8a0c' },
];
/** Spotun kilitlendiği top. */
const WINNER = 2;

export function MostLikelyChristmas() {
  return (
    <XmasScene game="most_likely" className="xmas-ml">
      <Tree x={120} y={760} s={1.1} />
      <Tree x={1480} y={760} s={1.1} />
      <g class="searchlight">
        <path d="M775 250 H825 L930 660 H670 Z" fill="#fff6c9" opacity=".35" />
        <circle cx="800" cy="540" r="135" fill="#fff6c9" opacity=".35" />
      </g>
      {BALLS.map((b, i) => (
        <g key={i} class={`ball ${i === WINNER ? 'winner' : ''}`} style={{ animationDelay: i === WINNER ? undefined : `${i * 0.12}s` }}>
          <path d={`M${b.x} 100 V460`} stroke="#d6c28a" stroke-width="4" />
          <rect x={b.x - 20} y="446" width="40" height="24" rx="6" fill="#ffd166" />
          <circle cx={b.x} cy="545" r="85" fill={b.color} />
          <ellipse cx={b.x - 30} cy="515" rx="18" ry="28" fill="#fff" opacity=".45" transform={`rotate(35 ${b.x - 30} 515)`} />
          <text x={b.x} y="578" text-anchor="middle" class="ball-mark">?</text>
        </g>
      ))}
      <g class="crown">
        <path d="M730 450 L715 360 L765 400 L800 335 L835 400 L885 360 L870 450 Z" fill="#ffd166" stroke="#8a5a00" stroke-width="6" stroke-linejoin="round" />
      </g>
    </XmasScene>
  );
}

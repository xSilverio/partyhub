// Sahne ve lobide kullanılan tema dekoru ve parçacıkları.
import type { ThemeId } from '../../types';
import { SKINS } from './skins';
import './scenes.css';

/** Tohumlu, tekrarlanabilir dağılım (0..1). */
export const spread = (i: number, m: number) => ((i * 73 + 19) % m) / m;

function Pine({ x, y, s }: { x: number; y: number; s: number }) {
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

/** `inset`: dar kutuda (lobi) kenar dekorlarını içeri kaydırır. */
interface ArtProps {
  inset: number;
}

const side = (dx: number) => `translate(${dx} 0)`;

function Christmas({ inset }: ArtProps) {
  return (
    <g>
      <circle cx={240 + inset} cy="340" r="70" fill="#fff3c4" class="moon" />
      <path d="M0 700 Q300 610 640 700 T1600 660 V900 H0 Z" fill="#bcd7ea" />
      <path d="M0 770 Q420 700 860 775 T1600 750 V900 H0 Z" fill="#eef7ff" />
      <Pine x={150 + inset} y={730} s={1.25} />
      <Pine x={330 + inset} y={715} s={0.75} />
      <Pine x={1460 - inset} y={725} s={1.15} />
    </g>
  );
}

function Neon({ inset }: ArtProps) {
  const towers = [[40, 300], [150, 210], [255, 360], [1255, 330], [1370, 230], [1480, 390]];
  return (
    <g>
      <g class="moon" transform={side(inset)}>
        <circle cx="240" cy="350" r="80" fill="#ff2bd6" opacity=".85" />
        {[0, 1, 2, 3].map((i) => <rect key={i} x="150" y={355 + i * 22} width="180" height={5 + i * 2} fill="#140a35" />)}
      </g>
      {towers.map(([x, h], i) => (
        <g key={i} transform={side(i < 3 ? inset : -inset)}>
          <rect x={x} y={700 - h!} width="95" height={h} fill="#120930" stroke={i % 2 ? '#ff2bd6' : '#21e6ff'} stroke-width="5" />
          {[0, 1, 2, 3].map((r) => <rect key={r} class="bulb" x={x! + 20} y={730 - h! + r * 45} width="55" height="12" fill={i % 2 ? '#21e6ff' : '#ff2bd6'} style={{ animationDelay: `${((i + r) % 4) * 0.2}s` }} />)}
        </g>
      ))}
      <rect x="0" y="700" width="1600" height="200" fill="#10072c" />
      <g stroke="#ff2bd6" stroke-width="3" opacity=".8">
        {[700, 722, 752, 795, 852].map((y) => <path key={y} d={`M0 ${y} H1600`} />)}
        {Array.from({ length: 21 }, (_, i) => <path key={i} d={`M${800 + (i - 10) * 70} 700 L${800 + (i - 10) * 260} 900`} />)}
      </g>
    </g>
  );
}

function DeadTree({ x, flip }: { x: number; flip?: boolean }) {
  return (
    <path
      transform={`translate(${x} 760) scale(${flip ? -1 : 1} 1)`}
      d="M-22 0 L-12 -190 L-90 -270 L-70 -275 L-10 -225 L-8 -300 L-40 -370 L-22 -372 L6 -310 L30 -390 L44 -385 L18 -290 L14 -220 L80 -280 L96 -274 L16 -180 L26 0 Z"
      fill="#140a06"
    />
  );
}

function Pumpkin({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-8" y="-70" width="16" height="26" rx="5" fill="#3a5a1c" />
      {[-34, 34, 0].map((dx) => <ellipse key={dx} cx={dx} cy="0" rx="44" ry="52" fill="#ff7a00" stroke="#a84b00" stroke-width="4" />)}
      <path class="window" d="M-38 -12 L-22 -34 L-10 -12 Z M10 -12 L22 -34 L38 -12 Z M-40 12 Q0 48 40 12 L22 20 L12 12 L0 24 L-12 12 L-22 20 Z" fill="#ffe08a" />
    </g>
  );
}

function Halloween({ inset }: ArtProps) {
  return (
    <g>
      <circle cx={240 + inset} cy="340" r="80" fill="#ffd27a" class="moon" />
      <path d="M0 710 Q300 630 660 710 T1600 680 V900 H0 Z" fill="#3a1d30" />
      {[[420, 700], [1180, 705], [1290, 730]].map(([x, y]) => (
        <path key={x} d={`M${x! - 36} ${y! + 40} V${y! - 30} Q${x} ${y! - 90} ${x! + 36} ${y! - 30} V${y! + 40} Z`} fill="#6d6478" />
      ))}
      <path d="M0 780 Q420 720 860 785 T1600 760 V900 H0 Z" fill="#1d0e14" />
      <DeadTree x={150 + inset} />
      <DeadTree x={1470 - inset} flip />
      <Pumpkin x={310 + inset} y={775} s={1} />
      <Pumpkin x={90 + inset} y={815} s={0.7} />
      <Pumpkin x={1350 - inset} y={790} s={0.85} />
    </g>
  );
}

function Crystal({ x, h, w }: { x: number; h: number; w: number }) {
  return (
    <g>
      <path d={`M${x - w} 760 L${x - w * 0.6} ${760 - h * 0.75} L${x} ${760 - h} L${x + w * 0.7} ${760 - h * 0.7} L${x + w} 760 Z`} fill="#171a22" stroke="#8b919d" stroke-width="3" />
      <path d={`M${x} ${760 - h} L${x - w * 0.15} 760 L${x - w} 760 L${x - w * 0.6} ${760 - h * 0.75} Z`} fill="#2b303d" />
    </g>
  );
}

function Obsidian({ inset }: ArtProps) {
  return (
    <g>
      <circle cx={240 + inset} cy="340" r="66" fill="none" stroke="#dfe5f2" stroke-width="5" class="moon" />
      <rect x="0" y="760" width="1600" height="140" fill="#07080b" />
      <path d="M0 760 H1600" stroke="#c9d1e0" stroke-width="3" />
      <path d="M140 795 H520 M1010 820 H1470 M600 855 H900" stroke="#6c8cff" stroke-width="3" opacity=".45" />
      <Crystal x={90 + inset} h={330} w={70} />
      <Crystal x={210 + inset} h={200} w={65} />
      <Crystal x={320 + inset} h={110} w={50} />
      <Crystal x={1300 - inset} h={130} w={55} />
      <Crystal x={1410 - inset} h={260} w={70} />
      <Crystal x={1520 - inset} h={370} w={75} />
    </g>
  );
}

export const ART = { christmas: Christmas, neon: Neon, halloween: Halloween, obsidian: Obsidian };

/** 1600x900'lük SVG içine çizilir: zemin dekoru ve üstteki ışık zinciri. */
export function Backdrop({ theme, inset = 0 }: { theme: ThemeId; inset?: number }) {
  const Art = ART[theme];
  return (
    <g>
      <Art inset={inset} />
      <Garland theme={theme} />
    </g>
  );
}

/** Üstteki ışık zinciri. */
export function Garland({ theme }: { theme: ThemeId }) {
  const { bulbs } = SKINS[theme];
  return (
    <g>
      <path d="M0 40 Q200 130 400 50 T800 50 T1200 50 T1600 50" fill="none" stroke="#ffffff" stroke-opacity=".18" stroke-width="5" />
      {Array.from({ length: 24 }, (_, i) => {
        const x = 34 + i * 67;
        const y = 66 + Math.round(Math.sin((i / 6) * Math.PI) ** 2 * 30);
        const color = bulbs[i % 4];
        const style = { animationDelay: `${(i % 4) * 0.18}s`, color };
        return theme === 'obsidian' ? (
          <path key={i} class="bulb" d={`M${x} ${y - 16} L${x + 8} ${y} L${x} ${y + 16} L${x - 8} ${y} Z`} fill={color} style={style} />
        ) : theme === 'neon' ? (
          <rect key={i} class="bulb" x={x - 7} y={y - 18} width="14" height="36" rx="7" fill={color} style={style} />
        ) : (
          <circle key={i} class="bulb" cx={x} cy={y} r="13" fill={color} style={style} />
        );
      })}
    </g>
  );
}

/** Kar, kıvılcım, kor ya da gümüş parıltı. */
export function Particles({ theme }: { theme: ThemeId }) {
  return (
    <div class={`particles ${theme}`} aria-hidden="true">
      {Array.from({ length: theme === 'obsidian' ? 40 : 60 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${spread(i, 101) * 100}%`,
            top: `${spread(i, 89) * 100}%`,
            width: `${4 + spread(i, 13) * 8}px`,
            height: `${4 + spread(i, 13) * 8}px`,
            animationDuration: `${3 + spread(i, 29) * 4}s`,
            animationDelay: `-${spread(i, 47) * 7}s`,
          }}
        />
      ))}
    </div>
  );
}

/** TV'nin arka planı. `inset` dar kutularda kenar dekorlarını içeri alır. */
export function LobbyArt({ theme, inset = 220 }: { theme: ThemeId; inset?: number }) {
  return (
    <div class={`lobby-art bg-${theme}`}>
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <Backdrop theme={theme} inset={inset} />
      </svg>
      <Particles theme={theme} />
    </div>
  );
}

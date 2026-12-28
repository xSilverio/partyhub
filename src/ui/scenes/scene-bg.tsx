// Düz renk kalan ekranların arka planı: tema manzarası + o anki oyunun nesneleri.
// Manzara iki alt köşeye kırpılır; böylece dikey telefonda da görünür.
import type { ScoreKey, ThemeId } from '../../types';
import { ART, Garland, Particles } from './backdrop';
import { SKINS, type Skin } from './skins';

export type BgGame = ScoreKey | 'final';

type Motif = (skin: Skin) => preact.JSX.Element;

const cube: Motif = (s) => (
  <g stroke={s.iceEdge} stroke-width="5" stroke-linejoin="round">
    <path d="M0 -70 L66 -34 L0 4 L-66 -34 Z" fill={s.ice[0]} />
    <path d="M-66 -34 L0 4 V76 L-66 38 Z" fill={s.ice[1]} />
    <path d="M66 -34 L0 4 V76 L66 38 Z" fill={s.ice[2]} />
  </g>
);
const flake: Motif = (s) => (
  <g stroke={s.ice[3]} stroke-width="9" stroke-linecap="round" fill="none">
    {[0, 60, 120].map((a) => <path key={a} transform={`rotate(${a})`} d="M0 -70 V70 M-18 -52 L0 -36 L18 -52 M-18 52 L0 36 L18 52" />)}
  </g>
);
const bottle: Motif = (s) => (
  <g transform="rotate(35)">
    <rect x="-13" y="-92" width="26" height="20" rx="4" fill={s.bottle.cap} />
    <path d="M-11 -74 H11 V-40 Q34 -26 34 0 V76 Q34 90 18 90 H-18 Q-34 90 -34 76 V0 Q-34 -26 -11 -40 Z" fill={s.bottle.body} stroke={s.bottle.edge} stroke-width="5" />
    <rect x="-34" y="14" width="68" height="40" fill={s.bottle.label} />
  </g>
);
const flame: Motif = (s) => (
  <g>
    <path d="M0 -82 C58 -20 62 20 48 48 C36 76 12 84 0 84 C-34 84 -58 58 -52 24 C-48 2 -34 -8 -30 -28 C-12 -16 -10 -2 -8 8 C14 -16 14 -48 0 -82 Z" fill={s.balls[4]} />
    <path d="M2 10 C28 34 30 52 20 66 C12 78 -16 78 -22 62 C-28 44 -6 36 2 10 Z" fill="#ffd166" />
  </g>
);
const hand: Motif = (s) => (
  <g fill={s.chair.seat} stroke={s.chair.stud} stroke-width="5">
    {[-42, -18, 6, 30].map((x, i) => <rect key={x} x={x} y={[-58, -82, -76, -52][i]} width="22" height="100" rx="11" />)}
    <rect x="-80" y="2" width="58" height="24" rx="12" transform="rotate(32 -50 14)" />
    <rect x="-44" y="0" width="96" height="78" rx="30" />
  </g>
);
const spotlight: Motif = (s) => (
  <g>
    <path d="M-12 -84 L-70 60 H70 L12 -84 Z" fill="#fff" opacity=".35" />
    <ellipse cx="0" cy="60" rx="70" ry="20" fill="#fff" opacity=".6" />
    <rect x="-20" y="-92" width="40" height="22" rx="8" fill={s.curtain.base} stroke={s.curtain.trim} stroke-width="5" />
  </g>
);
const crown: Motif = () => (
  <g fill="#ffd166" stroke="#a86b00" stroke-width="5" stroke-linejoin="round">
    <path d="M-72 46 L-84 -48 L-38 -10 L0 -66 L38 -10 L84 -48 L72 46 Z" />
    <rect x="-72" y="46" width="144" height="24" rx="6" />
  </g>
);
const questionBall: Motif = (s) => (
  <g>
    <circle r="72" fill={s.balls[1]} stroke="#fff" stroke-width="6" />
    <text y="34" text-anchor="middle" class="motif-mark">?</text>
  </g>
);
const bat: Motif = (s) => (
  <path d="M0 -14 L10 -30 L14 -12 Q50 -46 92 -30 Q78 -14 80 8 Q62 -6 50 14 Q36 -2 24 22 Q12 6 0 30 Q-12 6 -24 22 Q-36 -2 -50 14 Q-62 -6 -80 8 Q-78 -14 -92 -30 Q-50 -46 -14 -12 L-10 -30 Z" fill={s.house.roof} stroke={s.house.edge} stroke-width="4" />
);
const bloodMoon: Motif = () => (
  <g>
    <circle r="70" fill="#c2302a" />
    <circle cx="-22" cy="-18" r="16" fill="#8f1d1a" />
    <circle cx="24" cy="20" r="22" fill="#8f1d1a" />
  </g>
);
const bubble: Motif = (s) => (
  <g>
    <path d="M-78 -62 H78 Q90 -62 90 -50 V26 Q90 40 78 40 H-12 L-52 76 L-44 40 H-78 Q-90 40 -90 26 V-50 Q-90 -62 -78 -62 Z" fill={s.balls[0]} stroke="#fff" stroke-width="5" />
    <text y="22" text-anchor="middle" class="motif-mark">?</text>
  </g>
);
const heart: Motif = (s) => (
  <path d="M0 70 C-100 4 -82 -70 -36 -66 C-14 -64 -2 -46 0 -34 C2 -46 14 -64 36 -66 C82 -70 100 4 0 70 Z" fill={s.bulbs[0]} />
);
const swords: Motif = (s) => (
  <g stroke={s.moon} stroke-width="14" stroke-linecap="round" fill="none">
    <path d="M-66 -66 L46 46 M66 -66 L-46 46" />
    <path d="M22 66 L66 22 M-22 66 L-66 22 M52 52 L74 74 M-52 52 L-74 74" stroke={s.bulbs[1]} />
  </g>
);
const trophy: Motif = () => (
  <g fill="#ffd166" stroke="#a86b00" stroke-width="5">
    <path d="M-46 -70 H46 V-18 Q46 26 0 30 Q-46 26 -46 -18 Z" />
    <path d="M-46 -52 H-74 Q-74 -4 -36 0 M46 -52 H74 Q74 -4 36 0" fill="none" stroke="#ffd166" stroke-width="12" />
    <rect x="-9" y="28" width="18" height="30" />
    <rect x="-40" y="56" width="80" height="20" rx="5" />
  </g>
);
const star: Motif = (s) => (
  <path d="M0 -74 L20 -24 L74 -20 L32 16 L46 70 L0 40 L-46 70 L-32 16 L-74 -20 L-20 -24 Z" fill={s.bulbs[1]} />
);

const MOTIFS: Record<BgGame, [Motif, Motif]> = {
  ice_breaker: [cube, flake],
  truth_or_dare: [bottle, flame],
  nhie: [hand, spotlight],
  most_likely: [crown, questionBall],
  vampire: [bat, bloodMoon],
  know: [bubble, heart],
  duel: [swords, star],
  final: [trophy, star],
};

/** left%, top%, boyut (vmin), dönüş. Orta alan yazı için boş kalır. */
const SPOTS = [
  [3, 13, 19, -14],
  [80, 17, 16, 12],
  [-2, 42, 14, 8],
  [86, 50, 18, -10],
  [10, 70, 13, 16],
  [70, 76, 15, -18],
] as const;

export function SceneBg({ theme, game, fixed }: { theme: ThemeId; game?: BgGame; fixed?: boolean }) {
  const Art = ART[theme];
  return (
    <div class={`scene-bg bg-${theme} ${fixed ? 'fixed' : ''}`} data-game={game} aria-hidden="true">
      <svg class="bg-garland" viewBox="0 0 1600 150" preserveAspectRatio="xMidYMin slice">
        <Garland theme={theme} />
      </svg>
      {(['left', 'right'] as const).map((side) => (
        <svg key={side} class={`bg-corner ${side}`} viewBox={side === 'left' ? '0 460 470 440' : '1130 460 470 440'} preserveAspectRatio={side === 'left' ? 'xMinYMax meet' : 'xMaxYMax meet'}>
          <Art inset={0} />
        </svg>
      ))}
      <Particles theme={theme} />
      {game &&
        SPOTS.map(([left, top, size, turn], i) => (
          <svg key={i} class="bg-motif" viewBox="-100 -100 200 200" style={{ left: `${left}%`, top: `${top}%`, width: `${size}vmin`, rotate: `${turn}deg`, animationDelay: `-${i * 1.1}s` }}>
            {MOTIFS[game][i % 2]!(SKINS[theme])}
          </svg>
        ))}
    </div>
  );
}

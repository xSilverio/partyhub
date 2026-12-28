// Vampir Köylü girişi: ay yükselip kızarır, yarasalar geçer. Ekran karartılmaz.
import { spread } from './backdrop';
import { Hat } from './props';
import { SKINS, type Skin } from './skins';
import { ThemedScene, type SceneProps } from './themed';

function House({ x, w, h, c }: { x: number; w: number; h: number; c: Skin['house'] }) {
  const y = 760 - h;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={c.wall} />
      <path d={`M${x - 25} ${y + 8} L${x + w / 2} ${y - w * 0.5} L${x + w + 25} ${y + 8} Z`} fill={c.roof} />
      <path d={`M${x - 25} ${y + 8} L${x + w / 2} ${y - w * 0.5} L${x + w + 25} ${y + 8}`} fill="none" stroke={c.edge} stroke-width="18" stroke-linejoin="round" />
      <rect class="window" x={x + w * 0.18} y={y + h * 0.25} width={w * 0.24} height={w * 0.24} fill={c.window} />
      <rect x={x + w * 0.58} y={y + h - w * 0.4} width={w * 0.24} height={w * 0.4} fill="#3b2414" />
    </g>
  );
}

export function VampireScene({ theme }: SceneProps) {
  const { house, moon } = SKINS[theme];
  return (
    <ThemedScene theme={theme} game="vampire" className="scene-vamp">
      <circle class="blood-moon" cx="800" cy="480" r="190" style={{ '--moon': moon } as any} />
      <House x={290} w={200} h={150} c={house} />
      <House x={1090} w={230} h={175} c={house} />
      {/* vampir: pelerinli, temaya göre şapkalı */}
      <g class="vampire">
        <path d="M800 470 C700 520 660 660 630 790 Q690 750 720 790 Q760 750 800 790 Q840 750 880 790 Q910 750 970 790 C940 660 900 520 800 470 Z" fill="#14101f" stroke="#c81e3a" stroke-width="4" />
        <path d="M800 540 L740 470 L770 610 Z M800 540 L860 470 L830 610 Z" fill="#c81e3a" />
        <circle cx="800" cy="470" r="62" fill="#e8e4f0" />
        <circle cx="778" cy="462" r="9" fill="#e11d48" />
        <circle cx="822" cy="462" r="9" fill="#e11d48" />
        <path d="M774 496 Q800 512 826 496" fill="none" stroke="#3a0a18" stroke-width="6" />
        <path d="M782 501 l7 18 7 -15 Z M804 504 l7 15 7 -18 Z" fill="#fff" />
        <g transform="translate(800 425)">
          <Hat theme={theme} />
        </g>
      </g>
      {Array.from({ length: 14 }, (_, i) => (
        <g key={i} class="bat" style={{ '--y': `${260 + spread(i, 31) * 380}px`, animationDelay: `${0.8 + spread(i, 17) * 2}s` } as any}>
          <g transform={`scale(${0.6 + spread(i, 11) * 0.9})`}>
            <path class="wings" d="M0 0 Q-20 -35 -70 -20 Q-55 -10 -55 8 Q-40 -4 -28 12 Q-16 0 0 16 Q16 0 28 12 Q40 -4 55 8 Q55 -10 70 -20 Q20 -35 0 0 Z" fill="#14101f" />
          </g>
        </g>
      ))}
    </ThemedScene>
  );
}

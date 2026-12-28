// Ben Hiç girişi: kadife perde açılır, itiraf koltuğuna spot düşer.
import { Hat } from './props';
import { SKINS, type Skin } from './skins';
import { ThemedScene, type SceneProps } from './themed';

function Curtain({ side, c }: { side: 'left' | 'right'; c: Skin['curtain'] }) {
  return (
    <g class={`curtain ${side}`}>
      <g transform={side === 'right' ? 'translate(1600 0) scale(-1 1)' : undefined}>
        <rect x="-300" y="0" width="1100" height="900" fill={c.base} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <rect key={i} x={-260 + i * 160} y="0" width="60" height="900" fill={c.fold} />
        ))}
        <rect x="772" y="0" width="34" height="900" fill={c.trim} />
      </g>
    </g>
  );
}

export function NhieScene({ theme }: SceneProps) {
  const { curtain, chair } = SKINS[theme];
  return (
    <ThemedScene theme={theme} game="nhie" className="scene-nhie" over={<><Curtain side="left" c={curtain} /><Curtain side="right" c={curtain} /></>}>
      <path class="spot" d="M760 -20 H840 L1080 800 H520 Z" fill="#fff6c9" />
      <ellipse class="spot" cx="800" cy="800" rx="280" ry="45" fill="#fff6c9" />
      {/* itiraf koltuğu */}
      <g class="chair">
        <rect x="660" y="390" width="280" height="300" rx="90" fill={chair.frame} />
        <rect x="690" y="420" width="220" height="230" rx="70" fill={chair.seat} />
        {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={740 + (i % 3) * 60} cy={480 + Math.floor(i / 3) * 70} r="9" fill={chair.stud} />)}
        <rect x="625" y="560" width="80" height="170" rx="36" fill={chair.arm} />
        <rect x="895" y="560" width="80" height="170" rx="36" fill={chair.arm} />
        <rect x="690" y="620" width="220" height="90" rx="30" fill={chair.seat} />
        <rect x="660" y="725" width="30" height="55" fill="#5a3418" />
        <rect x="910" y="725" width="30" height="55" fill="#5a3418" />
        <g transform="translate(800 395)">
          <Hat theme={theme} />
        </g>
      </g>
    </ThemedScene>
  );
}

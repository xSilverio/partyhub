// Ben Hiç girişi: kadife perde açılır, itiraf koltuğuna spot düşer.
import { Tree, XmasScene } from './xmas';

function Curtain({ side }: { side: 'left' | 'right' }) {
  return (
    <g class={`curtain ${side}`}>
      <g transform={side === 'right' ? 'translate(1600 0) scale(-1 1)' : undefined}>
        <rect x="-300" y="0" width="1100" height="900" fill="#a3122c" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <rect key={i} x={-260 + i * 160} y="0" width="60" height="900" fill="#7d0c20" />
        ))}
        <rect x="772" y="0" width="34" height="900" fill="#fff" />
      </g>
    </g>
  );
}

export function NhieChristmas() {
  return (
    <XmasScene game="nhie" className="xmas-nhie" over={<><Curtain side="left" /><Curtain side="right" /></>}>
      <Tree x={230} y={730} s={1.1} />
      <Tree x={1370} y={730} s={1.1} />
      <path class="spot" d="M760 -20 H840 L1080 800 H520 Z" fill="#fff6c9" />
      <ellipse class="spot" cx="800" cy="800" rx="280" ry="45" fill="#fff6c9" />
      {/* itiraf koltuğu */}
      <g class="chair">
        <rect x="660" y="390" width="280" height="300" rx="90" fill="#8f1029" />
        <rect x="690" y="420" width="220" height="230" rx="70" fill="#c81e3a" />
        {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={740 + (i % 3) * 60} cy={480 + Math.floor(i / 3) * 70} r="9" fill="#ffd166" />)}
        <rect x="625" y="560" width="80" height="170" rx="36" fill="#a3122c" />
        <rect x="895" y="560" width="80" height="170" rx="36" fill="#a3122c" />
        <rect x="690" y="620" width="220" height="90" rx="30" fill="#c81e3a" />
        <rect x="660" y="725" width="30" height="55" fill="#5a3418" />
        <rect x="910" y="725" width="30" height="55" fill="#5a3418" />
        <path d="M748 395 Q800 250 885 330 L920 390 Q830 355 748 395 Z" fill="#e11d48" />
        <rect x="735" y="380" width="200" height="34" rx="17" fill="#fff" />
        <circle cx="894" cy="326" r="26" fill="#fff" />
      </g>
    </XmasScene>
  );
}

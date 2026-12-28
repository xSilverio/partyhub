// Doğruluk/Cesaret girişi: kenardaki masada şişe döner, ekrana yaklaşır ve her yeri kaplar.
import { Tree, XmasScene } from './xmas';

/** Merkezi (0,0) olan yatık şişe. */
function Bottle() {
  return (
    <g>
      <path d="M-170 -55 H50 C95 -55 100 -24 135 -22 H175 V22 H135 C100 24 95 55 50 55 H-170 Q-195 55 -195 30 V-30 Q-195 -55 -170 -55 Z" fill="#1f9d55" stroke="#bbf7d0" stroke-width="6" />
      <rect x="175" y="-27" width="30" height="54" rx="6" fill="#ffd166" />
      <rect x="-120" y="-55" width="130" height="110" fill="#c81e3a" />
      <path d="M-55 -32 l10 22 24 2 -18 16 6 24 -22 -13 -22 13 6 -24 -18 -16 24 -2 Z" fill="#ffd166" />
      <path d="M-175 -36 H40" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".55" />
    </g>
  );
}

export function BottleChristmas() {
  return (
    <XmasScene
      game="truth_or_dare"
      className="xmas-bottle"
      over={
        <g class="bottle-fly">
          <g class="bottle-spin">
            <Bottle />
          </g>
        </g>
      }
    >
      <Tree x={170} y={730} s={1.3} />
      <Tree x={1490} y={700} s={0.8} />
      {/* masa */}
      <g class="table">
        <rect x="1130" y="650" width="36" height="180" fill="#5a3418" />
        <ellipse cx="1148" cy="832" rx="120" ry="24" fill="#4a2a12" />
        <ellipse cx="1148" cy="640" rx="300" ry="105" fill="#7a4a24" />
        <ellipse cx="1148" cy="620" rx="300" ry="105" fill="#c81e3a" />
        <ellipse cx="1148" cy="620" rx="240" ry="80" fill="none" stroke="#fff" stroke-width="8" stroke-dasharray="4 22" stroke-linecap="round" />
      </g>
    </XmasScene>
  );
}

// Doğruluk/Cesaret girişi: kenardaki masada şişe döner, ekrana yaklaşır ve her yeri kaplar.
import { SKINS, type Skin } from './skins';
import { ThemedScene, type SceneProps } from './themed';

/** Merkezi (0,0) olan yatık şişe. */
function Bottle({ c }: { c: Skin['bottle'] }) {
  return (
    <g>
      <path d="M-170 -55 H50 C95 -55 100 -24 135 -22 H175 V22 H135 C100 24 95 55 50 55 H-170 Q-195 55 -195 30 V-30 Q-195 -55 -170 -55 Z" fill={c.body} stroke={c.edge} stroke-width="6" />
      <rect x="175" y="-27" width="30" height="54" rx="6" fill={c.cap} />
      <rect x="-120" y="-55" width="130" height="110" fill={c.label} />
      <path d="M-55 -32 l10 22 24 2 -18 16 6 24 -22 -13 -22 13 6 -24 -18 -16 24 -2 Z" fill={c.mark} />
      <path d="M-175 -36 H40" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".55" />
    </g>
  );
}

export function BottleScene({ theme }: SceneProps) {
  const { bottle, table } = SKINS[theme];
  return (
    <ThemedScene
      theme={theme}
      game="truth_or_dare"
      className="scene-bottle"
      over={
        <g class="bottle-fly">
          <g class="bottle-spin">
            <Bottle c={bottle} />
          </g>
        </g>
      }
    >
      {/* masa */}
      <g class="table">
        <rect x="1130" y="650" width="36" height="180" fill={table.leg} />
        <ellipse cx="1148" cy="832" rx="120" ry="24" fill={table.rim} />
        <ellipse cx="1148" cy="640" rx="300" ry="105" fill={table.rim} />
        <ellipse cx="1148" cy="620" rx="300" ry="105" fill={table.top} />
        <ellipse cx="1148" cy="620" rx="240" ry="80" fill="none" stroke={table.dots} stroke-width="8" stroke-dasharray="4 22" stroke-linecap="round" />
      </g>
    </ThemedScene>
  );
}

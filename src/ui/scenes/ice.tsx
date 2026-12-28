// Ice Breaker girişi: tokmak buz bloğunu kırar. Yalnızca hangi oyunun seçildiğini duyurur.
import { spread } from './backdrop';
import { Hammer } from './props';
import { makeShards, type Point } from './shards';
import { SKINS } from './skins';
import { ThemedScene, type SceneProps } from './themed';

const OUTLINE: Point[] = [
  [520, 350], [640, 305], [790, 322], [930, 298], [1060, 340], [1095, 470],
  [1072, 610], [1090, 718], [930, 735], [760, 720], [610, 740], [505, 700], [530, 560], [500, 450],
];
const IMPACT: Point = [925, 365];
const { shards, cracks } = makeShards(OUTLINE, IMPACT);
const path = (p: Point[]) => p.map((x) => x.join(',')).join(' ');

export function IceScene({ theme }: SceneProps) {
  const { ice, iceEdge } = SKINS[theme];
  return (
    <ThemedScene theme={theme} game="ice_breaker" className="scene-ice">
        <defs>
          <linearGradient id="ice" gradientUnits="userSpaceOnUse" x1="500" y1="290" x2="1100" y2="750">
            <stop offset="0" stop-color={ice[0]} />
            <stop offset=".35" stop-color={ice[1]} />
            <stop offset=".7" stop-color={ice[2]} />
            <stop offset="1" stop-color={ice[3]} />
          </linearGradient>
        </defs>

        <g class="quake">
          <ellipse class="ice-shadow" cx="800" cy="748" rx="330" ry="26" fill="#000" opacity=".22" />
          {shards.map((s, i) => (
            <polygon
              key={i}
              class="shard"
              points={path(s.points)}
              fill="url(#ice)"
              stroke="url(#ice)"
              stroke-width="2"
              style={{ '--dx': `${s.dx}px`, '--dy': `${s.dy}px`, '--spin': `${s.spin}deg` } as any}
            />
          ))}
          <g class="ice-shine">
            <polygon points={path(OUTLINE)} fill="none" stroke={iceEdge} stroke-width="9" stroke-linejoin="round" />
            <path d="M560 400 L650 345 M555 470 L720 355 M1040 640 L985 700" stroke="#fff" stroke-width="16" stroke-linecap="round" opacity=".75" />
          </g>
          {cracks.map((c, i) => (
            <polyline key={i} class="crack" points={path(c)} />
          ))}
        </g>

        <g class="hammer">
          <Hammer theme={theme} />
        </g>

        <g class="burst">
          {Array.from({ length: 36 }, (_, i) => {
            const a = (i / 36) * Math.PI * 2;
            const r = 180 + spread(i, 17) * 420;
            return <circle key={i} cx={IMPACT[0]} cy={IMPACT[1]} r={4 + spread(i, 7) * 10} fill={iceEdge} style={{ '--dx': `${Math.cos(a) * r}px`, '--dy': `${Math.sin(a) * r}px` } as any} />;
          })}
        </g>
      <rect class="flash" x="-200" y="-200" width="2000" height="1300" />
    </ThemedScene>
  );
}

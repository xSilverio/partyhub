// Ice Breaker girişi · Yılbaşı: şeker kamışı saplı tokmak buz bloğunu kırar.
// Yalnızca hangi oyunun seçildiğini duyurur; soru göstermez.
import { makeShards, type Point } from './shards';
import { spread, Tree, XmasScene } from './xmas';

const OUTLINE: Point[] = [
  [520, 350], [640, 305], [790, 322], [930, 298], [1060, 340], [1095, 470],
  [1072, 610], [1090, 718], [930, 735], [760, 720], [610, 740], [505, 700], [530, 560], [500, 450],
];
const IMPACT: Point = [925, 365];
const { shards, cracks } = makeShards(OUTLINE, IMPACT);
const path = (p: Point[]) => p.map((x) => x.join(',')).join(' ');

export function IceChristmas() {
  return (
    <XmasScene game="ice_breaker" className="xmas-ice">
        <defs>
          <linearGradient id="ice" gradientUnits="userSpaceOnUse" x1="500" y1="290" x2="1100" y2="750">
            <stop offset="0" stop-color="#e9fbff" />
            <stop offset=".35" stop-color="#9fdcf5" />
            <stop offset=".7" stop-color="#5fb3df" />
            <stop offset="1" stop-color="#bfeeff" />
          </linearGradient>
        </defs>

        <Tree x={150} y={730} s={1.25} />
        <Tree x={320} y={715} s={0.8} />
        <Tree x={1450} y={725} s={1.15} />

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
            <polygon points={path(OUTLINE)} fill="none" stroke="#f4fdff" stroke-width="9" stroke-linejoin="round" />
            <path d="M560 400 L650 345 M555 470 L720 355 M1040 640 L985 700" stroke="#fff" stroke-width="16" stroke-linecap="round" opacity=".75" />
          </g>
          {cracks.map((c, i) => (
            <polyline key={i} class="crack" points={path(c)} />
          ))}
        </g>

        <g class="hammer">
          {/* sap: şeker kamışı */}
          <path d="M1350 560 V120" stroke="#fff" stroke-width="46" stroke-linecap="round" fill="none" />
          <path d="M1350 560 V120" stroke="#e11d48" stroke-width="46" stroke-dasharray="34 40" fill="none" />
          {/* tokmak: kurdeleli hediye kutusu */}
          <rect x="1225" y="16" width="250" height="160" rx="22" fill="#c81e3a" />
          <rect x="1325" y="16" width="50" height="160" fill="#ffd166" />
          <rect x="1225" y="78" width="250" height="36" fill="#ffd166" />
          <path d="M1350 18 C1290 -50 1245 20 1350 18 C1455 20 1410 -50 1350 18 Z" fill="#ffd166" />
          <path d="M1225 40 Q1250 6 1300 20 Q1330 36 1362 16 Q1420 0 1475 40 V22 Q1475 8 1450 8 H1250 Q1225 8 1225 30 Z" fill="#fff" />
        </g>

        <g class="burst">
          {Array.from({ length: 36 }, (_, i) => {
            const a = (i / 36) * Math.PI * 2;
            const r = 180 + spread(i, 17) * 420;
            return <circle key={i} cx={IMPACT[0]} cy={IMPACT[1]} r={4 + spread(i, 7) * 10} fill="#fff" style={{ '--dx': `${Math.cos(a) * r}px`, '--dy': `${Math.sin(a) * r}px` } as any} />;
          })}
        </g>
      <rect class="flash" x="-200" y="-200" width="2000" height="1300" />
    </XmasScene>
  );
}

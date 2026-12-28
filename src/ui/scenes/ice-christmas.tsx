// Ice Breaker girişi · Yılbaşı: şeker kamışı saplı tokmak buz bloğunu kırar, soru içinden çıkar.
import { makeShards, type Point } from './shards';
import './scenes.css';

export const ICE_DURATION_MS = 5200;

const OUTLINE: Point[] = [
  [520, 350], [640, 305], [790, 322], [930, 298], [1060, 340], [1095, 470],
  [1072, 610], [1090, 718], [930, 735], [760, 720], [610, 740], [505, 700], [530, 560], [500, 450],
];
const IMPACT: Point = [925, 365];
const { shards, cracks } = makeShards(OUTLINE, IMPACT);
const path = (p: Point[]) => p.map((x) => x.join(',')).join(' ');

/** Tohumlu, tekrarlanabilir dağılım. */
const spread = (i: number, m: number) => ((i * 73 + 19) % m) / m;

function Tree({ x, y, s }: { x: number; y: number; s: number }) {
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

export function IceChristmas({ prompt }: { prompt: string }) {
  return (
    <div class="scene xmas-ice">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="ice" gradientUnits="userSpaceOnUse" x1="500" y1="290" x2="1100" y2="750">
            <stop offset="0" stop-color="#e9fbff" />
            <stop offset=".35" stop-color="#9fdcf5" />
            <stop offset=".7" stop-color="#5fb3df" />
            <stop offset="1" stop-color="#bfeeff" />
          </linearGradient>
        </defs>

        <circle cx="240" cy="190" r="70" fill="#fff3c4" />
        <path d="M0 700 Q300 610 640 700 T1600 660 V900 H0 Z" fill="#bcd7ea" />
        <path d="M0 770 Q420 700 860 775 T1600 750 V900 H0 Z" fill="#eef7ff" />
        <Tree x={150} y={730} s={1.25} />
        <Tree x={320} y={715} s={0.8} />
        <Tree x={1450} y={725} s={1.15} />

        <path d="M0 40 Q200 130 400 50 T800 50 T1200 50 T1600 50" fill="none" stroke="#1c3d2c" stroke-width="5" />
        {Array.from({ length: 24 }, (_, i) => {
          const x = 34 + i * 67;
          const y = 66 + Math.round(Math.sin((i / 6) * Math.PI) ** 2 * 30);
          return <circle key={i} class="bulb" cx={x} cy={y} r="13" fill={['#ff4d5a', '#ffd166', '#4ade80', '#60a5fa'][i % 4]} style={{ animationDelay: `${(i % 4) * 0.18}s` }} />;
        })}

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
            <text x="800" y="560" text-anchor="middle" class="frozen">ICE BREAKER</text>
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
      </svg>

      <div class="snow" aria-hidden="true">
        {Array.from({ length: 70 }, (_, i) => (
          <i
            key={i}
            style={{
              left: `${spread(i, 101) * 100}%`,
              width: `${4 + spread(i, 13) * 8}px`,
              height: `${4 + spread(i, 13) * 8}px`,
              animationDuration: `${3 + spread(i, 29) * 4}s`,
              animationDelay: `-${spread(i, 47) * 7}s`,
            }}
          />
        ))}
      </div>
      <div class="flash" />
      <div class="scene-text">
        <div class="scene-kicker">❄ Ice Breaker ❄</div>
        <div class="scene-prompt">{prompt}</div>
      </div>
    </div>
  );
}

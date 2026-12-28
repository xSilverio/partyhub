// Temaya özgü nesneler: tokmak ve şapka.
import type { ThemeId } from '../../types';

function Head({ theme }: { theme: ThemeId }) {
  switch (theme) {
    case 'christmas': // kurdeleli hediye kutusu
      return (
        <g>
          <rect x="1225" y="16" width="250" height="160" rx="22" fill="#c81e3a" />
          <rect x="1325" y="16" width="50" height="160" fill="#ffd166" />
          <rect x="1225" y="78" width="250" height="36" fill="#ffd166" />
          <path d="M1350 18 C1290 -50 1245 20 1350 18 C1455 20 1410 -50 1350 18 Z" fill="#ffd166" />
          <path d="M1225 40 Q1250 6 1300 20 Q1330 36 1362 16 Q1420 0 1475 40 V22 Q1475 8 1450 8 H1250 Q1225 8 1225 30 Z" fill="#fff" />
        </g>
      );
    case 'neon': // neon tüplü tokmak
      return (
        <g fill="none">
          <rect x="1225" y="16" width="250" height="160" rx="40" fill="#170d3a" stroke="#ff2bd6" stroke-width="16" />
          <rect x="1255" y="46" width="190" height="100" rx="22" stroke="#21e6ff" stroke-width="10" />
          <path d="M1365 56 L1320 102 H1352 L1335 138 L1385 88 H1352 Z" fill="#fff" />
        </g>
      );
    case 'halloween': // balkabağı tokmak
      return (
        <g>
          <rect x="1338" y="-22" width="24" height="46" rx="8" fill="#3a5a1c" />
          {[-70, 70, 0].map((dx) => <ellipse key={dx} cx={1350 + dx} cy="100" rx="72" ry="92" fill="#ff7a00" stroke="#a84b00" stroke-width="6" />)}
          <path d="M1275 75 L1305 45 L1325 80 Z M1375 80 L1395 45 L1425 75 Z M1270 120 Q1350 195 1430 120 L1390 135 L1370 118 L1350 142 L1330 118 L1310 135 Z" fill="#1c0b00" />
        </g>
      );
    case 'obsidian': // kara metal balyoz
      return (
        <g>
          <path d="M1210 48 L1248 16 H1452 L1490 48 V146 L1452 176 H1248 L1210 146 Z" fill="#1b1e24" stroke="#c9d1e0" stroke-width="8" />
          <path d="M1248 16 L1270 96 L1248 176 M1452 16 L1430 96 L1452 176 M1270 96 H1430" fill="none" stroke="#6c8cff" stroke-width="7" />
        </g>
      );
  }
}

const HANDLE: Record<ThemeId, [string, string]> = {
  christmas: ['#fff', '#e11d48'],
  neon: ['#21e6ff', '#ff2bd6'],
  halloween: ['#3b2414', '#6b4423'],
  obsidian: ['#2b303d', '#c9d1e0'],
};

/** Sapın ucu (1350,560), başlık sapın tepesinde. */
export function Hammer({ theme }: { theme: ThemeId }) {
  const [base, stripe] = HANDLE[theme];
  return (
    <g>
      <path d="M1350 560 V120" stroke={base} stroke-width="46" stroke-linecap="round" fill="none" />
      <path d="M1350 560 V120" stroke={stripe} stroke-width="46" stroke-dasharray="34 40" fill="none" />
      <Head theme={theme} />
    </g>
  );
}

/** (0,0) başın tepesidir. */
export function Hat({ theme }: { theme: ThemeId }) {
  switch (theme) {
    case 'christmas':
      return (
        <g>
          <path d="M-52 2 Q0 -128 85 -48 L120 7 Q30 -23 -60 2 Z" fill="#e11d48" />
          <rect x="-68" y="-12" width="138" height="26" rx="13" fill="#fff" />
          <circle cx="94" cy="-38" r="22" fill="#fff" />
        </g>
      );
    case 'halloween':
      return (
        <g>
          <path d="M-55 0 L10 -130 L65 -105 L32 -100 L55 0 Z" fill="#1a0b24" stroke="#9d4edd" stroke-width="4" />
          <ellipse cx="0" cy="2" rx="100" ry="17" fill="#1a0b24" stroke="#9d4edd" stroke-width="4" />
          <rect x="-47" y="-28" width="96" height="18" fill="#ff7a00" />
        </g>
      );
    case 'neon':
      return <ellipse cx="0" cy="-35" rx="78" ry="20" fill="none" stroke="#21e6ff" stroke-width="10" />;
    case 'obsidian':
      return (
        <g>
          <rect x="-50" y="-95" width="100" height="95" fill="#0a0b0d" stroke="#c9d1e0" stroke-width="4" />
          <rect x="-50" y="-28" width="100" height="18" fill="#6c8cff" />
          <rect x="-85" y="-6" width="170" height="16" rx="8" fill="#0a0b0d" stroke="#c9d1e0" stroke-width="4" />
        </g>
      );
  }
}

// Vampir Köylü girişi: ay yükselip kızarır, yarasalar geçer. Ekran karartılmaz.
import { spread, Tree, XmasScene } from './xmas';

function House({ x, w, h }: { x: number; w: number; h: number }) {
  const y = 760 - h;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="#6b3f2a" />
      <path d={`M${x - 25} ${y + 8} L${x + w / 2} ${y - w * 0.5} L${x + w + 25} ${y + 8} Z`} fill="#8f1029" />
      <path d={`M${x - 25} ${y + 8} L${x + w / 2} ${y - w * 0.5} L${x + w + 25} ${y + 8}`} fill="none" stroke="#fff" stroke-width="18" stroke-linejoin="round" />
      <rect class="window" x={x + w * 0.18} y={y + h * 0.25} width={w * 0.24} height={w * 0.24} fill="#ffd166" />
      <rect x={x + w * 0.58} y={y + h - w * 0.4} width={w * 0.24} height={w * 0.4} fill="#3b2414" />
    </g>
  );
}

export function VampireChristmas() {
  return (
    <XmasScene game="vampire" className="xmas-vamp">
      <circle class="blood-moon" cx="800" cy="480" r="190" />
      <House x={290} w={200} h={150} />
      <House x={1090} w={230} h={175} />
      <Tree x={130} y={740} s={1.2} />
      <Tree x={1480} y={740} s={1.2} />
      {/* vampir: pelerinli, Noel şapkalı */}
      <g class="vampire">
        <path d="M800 470 C700 520 660 660 630 790 Q690 750 720 790 Q760 750 800 790 Q840 750 880 790 Q910 750 970 790 C940 660 900 520 800 470 Z" fill="#14101f" />
        <path d="M800 540 L740 470 L770 610 Z M800 540 L860 470 L830 610 Z" fill="#c81e3a" />
        <circle cx="800" cy="470" r="62" fill="#e8e4f0" />
        <circle cx="778" cy="462" r="9" fill="#e11d48" />
        <circle cx="822" cy="462" r="9" fill="#e11d48" />
        <path d="M774 496 Q800 512 826 496" fill="none" stroke="#3a0a18" stroke-width="6" />
        <path d="M782 501 l7 18 7 -15 Z M804 504 l7 15 7 -18 Z" fill="#fff" />
        <path d="M740 432 Q790 330 880 385 L868 432 Q810 400 740 432 Z" fill="#e11d48" />
        <rect x="732" y="418" width="138" height="26" rx="13" fill="#fff" />
        <circle cx="884" cy="388" r="20" fill="#fff" />
      </g>
      {Array.from({ length: 14 }, (_, i) => (
        <g key={i} class="bat" style={{ '--y': `${260 + spread(i, 31) * 380}px`, animationDelay: `${0.8 + spread(i, 17) * 2}s` } as any}>
          <g transform={`scale(${0.6 + spread(i, 11) * 0.9})`}>
            <path class="wings" d="M0 0 Q-20 -35 -70 -20 Q-55 -10 -55 8 Q-40 -4 -28 12 Q-16 0 0 16 Q16 0 28 12 Q40 -4 55 8 Q55 -10 70 -20 Q20 -35 0 0 Z" fill="#14101f" />
          </g>
        </g>
      ))}
    </XmasScene>
  );
}

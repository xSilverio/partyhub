// Ekran arka planı: giriş sahneleriyle aynı pixel manzara ve o anki oyunun nesneleri.
import { useEffect, useRef } from 'preact/hooks';
import type { ScoreKey, ThemeId } from '../../types';
import { PALETTES, backdrop, foreground, garland } from './pixel/backdrop';
import { COLORS, ICONS, type IconName } from './pixel/icons';
import { H, W, clamp, hash, into, layer } from './pixel/kit';
import { SANTA_H, SANTA_W, santa } from './pixel/santa';
import { reduceMotion } from '../motion';
import './scenes.css';

export type BgGame = ScoreKey | 'final';

const MOTIFS: Record<BgGame, [IconName, IconName]> = {
  ice_breaker: ['cube', 'flake'],
  truth_or_dare: ['bottle', 'flame'],
  nhie: ['hand', 'star'],
  most_likely: ['crown', 'bubble'],
  vampire: ['bat', 'moon'],
  know: ['bubble', 'heart'],
  duel: ['swords', 'star'],
  lookalike: ['crown', 'star'],
  whowrote: ['bubble', 'star'],
  taboo: ['cross', 'bubble'],
  wavelength: ['heart', 'star'],
  charades: ['tv', 'star'],
  twotruths: ['bubble', 'cross'],
  estate: ['star', 'flame'],
  final: ['trophy', 'star'],
};

/** Yatay ve dikey oran olarak konum; orta alan yazı için boş kalır. */
const SPOTS = [[.05, .2], [.86, .24], [.03, .47], [.89, .52], [.12, .7], [.8, .72]] as const;

function icon(c: CanvasRenderingContext2D, name: IconName, x: number, y: number, size: number) {
  ICONS[name].forEach((row, j) =>
    [...row].forEach((k, i) => {
      const color = COLORS[k.toLowerCase()];
      if (!color) return;
      c.fillStyle = color;
      c.fillRect(Math.round(x) + i * size, Math.round(y) + j * size, size, size);
    }),
  );
}

/**
 * Manzara 320×180 çizilir. Daha dar (dikey) ekranlarda iki kenar parçası yan yana konur,
 * böylece yan dekorlar kaybolmaz; üstte kalan boşluk gökyüzüyle dolar.
 */
function paint(out: CanvasRenderingContext2D, scene: CanvasRenderingContext2D, theme: ThemeId, t: number, game?: BgGame) {
  const { width, height } = out.canvas, p = PALETTES[theme], half = width / 2, top = height - H;
  scene.clearRect(0, 0, W, H);
  // uzun ekranda süs dizisi yalnızca tepede sarkar
  into(scene, () => { backdrop(theme, t); foreground(theme, t, !top); });
  out.fillStyle = p.sky[0]!;
  out.fillRect(0, 0, width, height);
  for (let i = 0; i < top / 4; i++) {
    out.fillStyle = Math.sin(t * 2 + i) > -.3 ? '#fff' : p.sky[2]!;
    out.fillRect(Math.floor(hash(i, 7) * width), Math.floor(hash(i, 8) * top), 1, 1);
  }
  out.drawImage(scene.canvas, 0, 0, half, H, 0, top, half, H);
  out.drawImage(scene.canvas, W - half, 0, half, H, half, top, half, H);
  if (top > 0) {
    // süs dizileri ekranın tepesinde de sarksın
    scene.clearRect(0, 0, W, H);
    into(scene, () => garland(theme, p, t));
    out.drawImage(scene.canvas, 0, 0, 72, 40, 0, 0, 72, 40);
    out.drawImage(scene.canvas, W - 72, 0, 72, 40, width - 72, 0, 72, 40);
    for (let i = 0; i < top / 6; i++) {
      out.fillStyle = p.particle[i % 2]!;
      const y = (hash(i, 9) * top + (8 + (i % 3) * 8) * t) % top;
      out.fillRect(Math.floor((hash(i, 10) * width + 6 * t) % width), Math.floor(y), 1, 1);
    }
  }
  if (!game) return;
  out.globalAlpha = .85;
  SPOTS.forEach(([x, y], i) => {
    const size = width < 240 || i % 3 ? 1 : 2;
    icon(out, MOTIFS[game][i % 2]!, x * (width - 12 * size) , y * height + Math.round(Math.sin(t * 1.4 + i * 1.7) * 3), size);
  });
  out.globalAlpha = 1;
}

/** Kızak kaç saniyede bir geçer, ilki ne zaman; saniyede kaç manzara pikseli ilerler. */
const EVERY = 45, FIRST = 4, SPEED = 46;

/**
 * Manzara saniyede 8 kez çizilir; kızak ayrı küçük tuvalde piksel piksel kayar, böylece akıcıdır ve manzarayı yormaz.
 * Her geçişte yönü ve yüksekliği değişir.
 */
function Santa() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, c = canvas.getContext('2d')!;
    const scenery = canvas.parentElement!.querySelector('canvas')!;
    let frame = 0, timer = 0, drawn = -1;
    const fly = () => {
      const t = performance.now() / 1000 - FIRST, pass = Math.floor(t / EVERY), now = t - pass * EVERY;
      const { width, height } = scenery, x = Math.round(now * SPEED) - SANTA_W;
      if (t < 0 || x > width) {
        canvas.style.visibility = 'hidden';
        timer = window.setTimeout(() => (frame = requestAnimationFrame(fly)), (t < 0 ? -t : EVERY - now) * 1000);
        return;
      }
      const step = Math.floor(t * 10);
      if (step !== drawn) santa(c, (drawn = step) / 10);
      // dikey ekranda üstteki geniş gökyüzünü de kullanır
      const lane = 26 + hash(pass, 11) * (height - H + 14), k = (x + SANTA_W) / (width + SANTA_W);
      const y = Math.round(lane - Math.sin(k * Math.PI) * 10), px = scenery.clientWidth / width, back = pass % 2 !== 0;
      canvas.style.width = `${SANTA_W * px}px`;
      canvas.style.height = `${SANTA_H * px}px`;
      canvas.style.transform = `translate(${(back ? width - SANTA_W - x : x) * px}px, ${y * px}px)${back ? ' scaleX(-1)' : ''}`;
      canvas.style.visibility = 'visible';
      frame = requestAnimationFrame(fly);
    };
    fly();
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
  }, []);
  return <canvas ref={ref} class="santa" width={SANTA_W} height={SANTA_H} />;
}

/** `calm`: üstünde ikinci bir manzara varken kızak iki kez görünmesin. */
export function PixelBg({ theme, game, fixed, calm, class: cls = 'scene-bg' }: { theme: ThemeId; game?: BgGame; fixed?: boolean; calm?: boolean; class?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, c = canvas.getContext('2d')!, scene = layer();
    const still = reduceMotion();
    const draw = () => {
      const aspect = canvas.clientWidth / canvas.clientHeight;
      if (!Number.isFinite(aspect) || !aspect) return;
      const width = Math.round(clamp((180 * aspect - 160) / 160) * 80) * 2 + 160;
      const height = Math.max(H, Math.round(width / aspect));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      paint(c, scene, theme, still ? 1 : performance.now() / 1000, game);
    };
    draw();
    const resize = new ResizeObserver(draw);
    resize.observe(canvas);
    const timer = still ? undefined : setInterval(draw, 125);
    return () => { clearInterval(timer); resize.disconnect(); };
  }, [theme, game]);
  return (
    <div class={`${cls} ${fixed ? 'fixed' : ''}`} data-game={game} aria-hidden="true">
      <canvas ref={ref} />
      {theme === 'christmas' && !calm && !reduceMotion() && <Santa />}
    </div>
  );
}

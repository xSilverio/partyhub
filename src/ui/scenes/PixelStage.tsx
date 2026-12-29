// Pixel art sahnesini tam ekran oynatır; sahne sonunda saydamlaşan tuvalin altında oyun ekranı görünür.
import { useEffect, useRef } from 'preact/hooks';
import type { ThemeId } from '../../types';
import { reduceMotion } from '../motion';
import type { SceneKey } from './pixel';
import { SCENES } from './pixel';
import { H, W, into } from './pixel/kit';
import { playSound } from './sfx';
import './scenes.css';

/** Hareket azaltma açıkken sahne yerine gösterilen tek karenin süresi. */
const STILL_MS = 1800;

interface Props {
  game: SceneKey;
  theme: ThemeId;
  onDone(): void;
}

export function PixelStage({ game, theme, onDone }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const scene = SCENES[game];
    const silence = playSound(game);
    if (reduceMotion()) {
      ctx.clearRect(0, 0, W, H);
      into(ctx, () => scene.draw(scene.duration * .5, theme));
      const timer = setTimeout(() => done.current(), STILL_MS);
      return () => { clearTimeout(timer); silence(); };
    }
    const hush = scene.hush ? setTimeout(silence, scene.hush * 1000) : undefined;
    let start: number | undefined, frame = 0, last = -1;
    const tick = (now: number) => {
      start ??= now;
      // pixel art hissi: saniyede 15 kare
      const step = Math.floor(((now - start) / 1000) * 15);
      if (step !== last) {
        last = step;
        ctx.clearRect(0, 0, W, H);
        into(ctx, () => scene.draw(step / 15, theme));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    // Arka plandaki sekmede kare gelmese de sahne kapanır.
    const timer = setTimeout(() => done.current(), scene.duration * 1000);
    // Sahne atlanırsa sesler de kesilir.
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); clearTimeout(hush); silence(); };
  }, [game, theme]);

  return <canvas ref={ref} class="pixel-scene" width={W} height={H} data-game={game} onClick={() => done.current()} />;
}

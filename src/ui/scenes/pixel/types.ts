import type { ThemeId } from '../../../types';
import type { Cue } from '../sfx';

export interface PixelScene {
  /** Saniye; sonunda tuval tamamen boşalmış olur. */
  duration: number;
  /** Görüntüyle eşleşen ses anları. */
  cues: readonly Cue[];
  /** `t` anındaki kareyi geçerli katmana çizer. Aynı `t` hep aynı kareyi verir. */
  draw(t: number, theme: ThemeId): void;
}

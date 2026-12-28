import type { ThemeId } from '../../../types';

export interface PixelScene {
  /** Saniye; sonunda tuval tamamen boşalmış olur. */
  duration: number;
  /** `t` anındaki kareyi geçerli katmana çizer. Aynı `t` hep aynı kareyi verir. */
  draw(t: number, theme: ThemeId): void;
}

import type { ThemeId } from '../../../types';

export interface PixelScene {
  /** Saniye; sonunda tuval tamamen boşalmış olur. */
  duration: number;
  /** Sesin kısıldığı an; kaydın sonundaki cam sesi sahnenin sonuna uymuyorsa. */
  hush?: number;
  /** `t` anındaki kareyi geçerli katmana çizer. Aynı `t` hep aynı kareyi verir. */
  draw(t: number, theme: ThemeId): void;
}

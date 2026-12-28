import { describe, expect, it } from 'vitest';
import { titleFor } from '../src/ui/scenes/pixel/common';
import { SCENES } from '../src/ui/scenes/pixel';
import { GAME_NAMES, type ScoreKey } from '../src/types';

describe('pixel art sahneleri', () => {
  it('her oyunun bir sahnesi ve başlığı var', () => {
    expect(Object.keys(SCENES).sort()).toEqual(Object.keys(GAME_NAMES).sort());
    for (const key of Object.keys(GAME_NAMES) as ScoreKey[]) {
      expect(titleFor(key).join(' ').length).toBeGreaterThan(0);
      expect(SCENES[key].duration).toBeGreaterThan(3);
      expect(SCENES[key].cues.length).toBeGreaterThan(0);
      for (const [at] of SCENES[key].cues) expect(at >= 0 && at < SCENES[key].duration).toBe(true);
    }
  });
});

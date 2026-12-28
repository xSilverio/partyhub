import { describe, expect, it } from 'vitest';
import { titleFor } from '../src/ui/scenes/pixel/common';
import { SCENES, type SceneKey } from '../src/ui/scenes/pixel';
import { SOUNDS } from '../src/ui/scenes/sfx';
import { GAME_NAMES, type ScoreKey } from '../src/types';

describe('pixel art sahneleri', () => {
  it('her oyunun bir sahnesi ve başlığı var', () => {
    const keys = (Object.keys(GAME_NAMES) as ScoreKey[]).filter((k) => !['lookalike', 'whowrote', 'taboo', 'wavelength', 'charades'].includes(k)) as SceneKey[];
    expect(Object.keys(SCENES).sort()).toEqual([...keys].sort());
    for (const key of keys) {
      expect(titleFor(key).join(' ').length).toBeGreaterThan(0);
      expect(SCENES[key].duration).toBeGreaterThan(3);
      expect(SOUNDS[key]).toMatch(/\.wav/);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { titleFor } from '../src/ui/scenes/pixel/common';
import { SCENES, type SceneKey } from '../src/ui/scenes/pixel';
import { SOUNDS } from '../src/ui/scenes/sfx';
import { GAME_NAMES, type ScoreKey } from '../src/types';

describe('pixel art sahneleri', () => {
  it('her oyunun bir sahnesi ve başlığı var', () => {
    const keys = Object.keys(GAME_NAMES) as SceneKey[];
    const silent: ScoreKey[] = ['lookalike', 'whowrote', 'taboo', 'wavelength', 'charades', 'twotruths'];
    expect(Object.keys(SCENES).sort()).toEqual([...keys].sort());
    for (const key of keys) {
      expect(titleFor(key).join(' ').length).toBeGreaterThan(0);
      expect(SCENES[key].duration).toBeGreaterThan(3);
      if (!silent.includes(key)) expect(SOUNDS[key]).toMatch(/\.wav/);
    }
  });
});

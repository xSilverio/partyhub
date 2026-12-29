import { describe, expect, it } from 'vitest';
import { titleFor } from '../src/ui/scenes/pixel/common';
import { hasGlyphs } from '../src/ui/scenes/pixel/title';
import { SCENES, type SceneKey } from '../src/ui/scenes/pixel';
import { SOUNDS } from '../src/ui/scenes/sfx';
import { GAME_NAMES } from '../src/types';

describe('pixel art sahneleri', () => {
  it('her oyunun bir sahnesi ve başlığı var', () => {
    const keys = Object.keys(GAME_NAMES) as SceneKey[];
    expect(Object.keys(SCENES).sort()).toEqual([...keys].sort());
    for (const key of keys) {
      expect(titleFor(key).join(' ').length).toBeGreaterThan(0);
      expect(SCENES[key].duration).toBeGreaterThan(3);
      expect(SOUNDS[key]).toMatch(/\.mp3/);
    }
  });

  it('başlıktaki her harf pixel yazıda var ve satır ekrana sığar', () => {
    for (const key of Object.keys(GAME_NAMES) as SceneKey[]) {
      for (const line of [...titleFor(key), ...titleFor(key, 'funny')]) {
        expect(hasGlyphs(line), line).toBe(true);
        expect([...line].length, line).toBeLessThanOrEqual(16);
      }
    }
  });

  it('komik modda yalnızca o oyunun başlığı değişir', () => {
    expect(titleFor('lookalike', 'funny')).toEqual(['TİPE BAK!']);
    expect(titleFor('lookalike')).toEqual(['TIPKISININ', 'AYNISI']);
    expect(titleFor('taboo', 'funny')).toEqual(titleFor('taboo'));
  });

  it('her oyunun kendi sahnesi var; ortak sahne kullanılmaz', () => {
    const scenes = Object.values(SCENES);
    expect(new Set(scenes).size).toBe(scenes.length);
  });
});

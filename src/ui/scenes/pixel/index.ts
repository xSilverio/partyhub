import type { ScoreKey } from '../../../types';
import { bottleScene } from './bottle';
import { duelScene } from './duel';
import { iceScene } from './ice';
import { knowScene } from './know';
import { mostLikelyScene } from './mostlikely';
import { nhieScene } from './nhie';
import type { PixelScene } from './types';
import { vampireScene } from './vampire';

export type { PixelScene } from './types';

/** Giriş sahnesi olan oyunlar. */
export type SceneKey = Exclude<ScoreKey, 'lookalike' | 'whowrote' | 'taboo' | 'wavelength' | 'charades'>;

export const SCENES: Record<SceneKey, PixelScene> = {
  ice_breaker: iceScene,
  truth_or_dare: bottleScene,
  nhie: nhieScene,
  most_likely: mostLikelyScene,
  vampire: vampireScene,
  know: knowScene,
  duel: duelScene,
};

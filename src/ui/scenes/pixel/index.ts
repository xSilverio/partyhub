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

export const SCENES: Record<ScoreKey, PixelScene> = {
  ice_breaker: iceScene,
  truth_or_dare: bottleScene,
  nhie: nhieScene,
  most_likely: mostLikelyScene,
  vampire: vampireScene,
  know: knowScene,
  duel: duelScene,
};

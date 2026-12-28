import type { ScoreKey } from '../../../types';
import { bottleScene } from './bottle';
import { cardScene } from './card';
import { duelScene } from './duel';
import { iceScene } from './ice';
import { knowScene } from './know';
import { mostLikelyScene } from './mostlikely';
import { nhieScene } from './nhie';
import type { PixelScene } from './types';
import { vampireScene } from './vampire';

export type { PixelScene } from './types';

export type SceneKey = ScoreKey;

export const SCENES: Record<SceneKey, PixelScene> = {
  ice_breaker: iceScene,
  truth_or_dare: bottleScene,
  nhie: nhieScene,
  most_likely: mostLikelyScene,
  vampire: vampireScene,
  know: knowScene,
  duel: duelScene,
  lookalike: cardScene('lookalike', ['crown', 'star']),
  whowrote: cardScene('whowrote', ['bubble', 'star']),
  taboo: cardScene('taboo', ['cross', 'bubble']),
  wavelength: cardScene('wavelength', ['heart', 'star']),
  charades: cardScene('charades', ['tv', 'star']),
  twotruths: cardScene('twotruths', ['bubble', 'cross']),
};

import type { ScoreKey } from '../../../types';
import { bottleScene } from './bottle';
import { charadesScene } from './charades';
import { duelScene } from './duel';
import { estateScene } from './estate';
import { iceScene } from './ice';
import { knowScene } from './know';
import { lookalikeScene } from './lookalike';
import { mostLikelyScene } from './mostlikely';
import { nhieScene } from './nhie';
import { tabooScene } from './taboo';
import { twotruthsScene } from './twotruths';
import type { PixelScene } from './types';
import { vampireScene } from './vampire';
import { wavelengthScene } from './wavelength';
import { whowroteScene } from './whowrote';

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
  lookalike: lookalikeScene,
  whowrote: whowroteScene,
  taboo: tabooScene,
  wavelength: wavelengthScene,
  charades: charadesScene,
  twotruths: twotruthsScene,
  estate: estateScene,
};

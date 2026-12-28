import { duelExtension } from '../duel';
import type { Extension, GameModule } from '../engine';
import type { GameId } from '../../types';
import { iceBreaker } from './iceBreaker';
import { mostLikely } from './mostLikely';
import { nhie } from './nhie';
import { truthOrDare } from './truthOrDare';

export const MODULES: Partial<Record<GameId, GameModule>> = {
  ice_breaker: iceBreaker,
  nhie,
  truth_or_dare: truthOrDare,
  most_likely: mostLikely,
};
export const EXTENSIONS: Extension[] = [duelExtension];

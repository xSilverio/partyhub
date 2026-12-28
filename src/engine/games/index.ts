import { jukeboxExtension } from '../../jukebox/extension';
import { duelExtension } from '../duel';
import { finalExtension } from '../final';
import type { Extension, GameModule } from '../engine';
import type { GameId } from '../../types';
import { iceBreakerExtension } from '../iceBreaker';
import { know } from './know';
import { lookalike } from './lookalike';
import { mostLikely } from './mostLikely';
import { nhie } from './nhie';
import { truthOrDare } from './truthOrDare';
import { vampire } from './vampire';
import { whoWrote } from './whoWrote';

export const MODULES: Partial<Record<GameId, GameModule>> = {
  know,
  lookalike,
  whowrote: whoWrote,
  nhie,
  truth_or_dare: truthOrDare,
  most_likely: mostLikely,
  vampire,
};
export const EXTENSIONS: Extension[] = [duelExtension, iceBreakerExtension, finalExtension, jukeboxExtension];

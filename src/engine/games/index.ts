import { jukeboxExtension } from '../../jukebox/extension';
import { duelExtension } from '../duel';
import { finalExtension } from '../final';
import type { Extension, GameModule } from '../engine';
import type { GameId } from '../../types';
import { iceBreakerExtension } from '../iceBreaker';
import { charades } from './charades';
import { estate } from './estate';
import { know } from './know';
import { lookalike } from './lookalike';
import { mostLikely } from './mostLikely';
import { nhie } from './nhie';
import { taboo } from './taboo';
import { truthOrDare } from './truthOrDare';
import { twoTruths } from './twoTruths';
import { vampire } from './vampire';
import { wavelength } from './wavelength';
import { whoWrote } from './whoWrote';

export const MODULES: Partial<Record<GameId, GameModule>> = {
  know,
  lookalike,
  whowrote: whoWrote,
  taboo,
  wavelength,
  charades,
  twotruths: twoTruths,
  nhie,
  truth_or_dare: truthOrDare,
  most_likely: mostLikely,
  vampire,
  estate,
};
export const EXTENSIONS: Extension[] = [duelExtension, iceBreakerExtension, finalExtension, jukeboxExtension];

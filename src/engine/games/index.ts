import type { Extension, GameModule } from '../engine';
import type { GameId } from '../../types';

export const MODULES: Partial<Record<GameId, GameModule>> = {};
export const EXTENSIONS: Extension[] = [];

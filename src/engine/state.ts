// Host'un (TV) tuttuğu gizli tam durum. Telefonlara asla bu hâliyle gitmez.
import type { Difficulty, GameId, Player, Question, ThemeId, TimelineEvent, TodKind, QuestionGame } from '../types';
import type { Rng } from '../questions/rng';

export interface GameState {
  id: GameId;
  round: number;
  data: any;
  /** Bu oyun oturumunda kazanılan puanlar. */
  gained: Record<string, number>;
}

export interface Summary {
  seq: number;
  game: GameId;
  rows: { id: string; name: string; points: number }[];
}

export interface Duel {
  id: string;
  a: string;
  b: string;
  status: 'pending' | 'picking' | 'done';
  picks: Record<string, string>;
  winnerId: string | null;
  at: number;
}

export interface Track {
  id: string;
  source: 'youtube' | 'spotify' | 'local';
  ref: string;
  label: string;
  by: string;
}

export interface FinalState {
  step: number;
  highlights: number[];
  /** İşaretleri Gemini mi seçti. */
  ai: boolean;
}

export interface HostState {
  code: string;
  theme: ThemeId;
  difficulty: Difficulty;
  players: Record<string, Player>;
  gmId: string | null;
  game: GameState | null;
  duels: Duel[];
  timeline: TimelineEvent[];
  summary: Summary | null;
  seq: number;
  final: FinalState | null;
  jukebox: { queue: Track[]; current: Track | null; library: string[] };
  notice: string | null;
}

export function newState(code: string): HostState {
  return {
    code,
    theme: 'neon',
    difficulty: 'soft',
    players: {},
    gmId: null,
    game: null,
    duels: [],
    timeline: [],
    summary: null,
    seq: 0,
    final: null,
    jukebox: { queue: [], current: null, library: [] },
    notice: null,
  };
}

export interface Ctx {
  state: HostState;
  now: number;
  rng: Rng;
  draw(game: QuestionGame, kind?: TodKind): Promise<Question>;
  /** Timeline'daki öne çıkan satır indeksleri; AI yoksa null. */
  pickHighlights?(lines: string[]): Promise<number[] | null>;
}

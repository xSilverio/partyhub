// Host'un (TV) tuttuğu gizli tam durum. Telefonlara asla bu hâliyle gitmez.
import type { DuelKind } from '../duels';
import type { GameMode } from '../games';
import type { Difficulty, GameId, Player, Question, ThemeId, TimelineEvent, TodKind, QuestionGame } from '../types';
import type { Rng } from '../questions/rng';

export interface GameState {
  id: GameId;
  /** Oyunun farklı oynanışı; yoksa asıl hâli. */
  mode?: GameMode;
  round: number;
  /** Yalnızca bu oyunun zorluğu; başlarken partinin ayarından alınır. Eski kayıtta bulunmaz. */
  difficulties?: Difficulty[];
  data: any;
  /** Bu oyun oturumunda kazanılan puanlar. */
  gained: Record<string, number>;
  /** Sonuç ekranından kendiliğinden geçileceği an. */
  autoAt?: number;
  /** Son ceza aralığında bakılan an ve o andaki puanlar. */
  checked?: string;
  mark?: Record<string, number>;
}

export interface Summary {
  seq: number;
  game: GameId;
  mode?: GameMode;
  rows: { id: string; name: string; points: number }[];
}

export interface Duel {
  id: string;
  a: string;
  b: string;
  status: 'pending' | 'picking' | 'done';
  /** Süren turun seçimleri. */
  picks: Record<string, string>;
  winnerId: string | null;
  at: number;
  /** Aşağıdakiler eski kayıtlarda yoktur: tek tur taş-kağıt-makas sayılır. */
  kind?: DuelKind;
  rounds?: number;
  round?: number;
  /** Kazanılan tur sayıları. */
  wins?: Record<string, number>;
  /** Son biten tur. */
  last?: DuelRound;
  /** Refleks: yeşilin yanma gecikmesi (ms). */
  wait?: number;
}

export interface DuelRound {
  round: number;
  picks: Record<string, string>;
  winnerId: string | null;
}

export interface Bond {
  /** Kaç kez Ice Breaker oynadılar. */
  met: number;
  /** "Beni Tanıyor musun" tahminleri. */
  hit: number;
  total: number;
}

export interface IceSession {
  id: string;
  a: string;
  b: string;
  q: string;
  round: number;
  /** Yalnızca bu sohbetin zorluğu; ikisi de değiştirebilir. */
  difficulties?: Difficulty[];
  /** İstek henüz kabul edilmedi; `b` cevaplayacak. */
  pending?: boolean;
  /** İsteğin gönderildiği an. */
  at?: number;
}

export interface Track {
  id: string;
  source: 'youtube' | 'spotify' | 'local';
  ref: string;
  label: string;
  by: string;
}

/** TV'nin Spotify'dan okuduğu anlık durum; `at` anındaki konum. */
export interface NowPlaying {
  shuffle?: boolean;
  title: string;
  artist: string;
  progress: number;
  duration: number;
  playing: boolean;
  at: number;
}

export interface SongResult {
  ref: string;
  title: string;
  artist: string;
  /** Küçük albüm kapağı. */
  image?: string;
}

export interface SongSearch {
  q: string;
  results: SongResult[];
  error?: string;
}

export interface JukeboxState {
  queue: Track[];
  current: Track | null;
  library: string[];
  /** Aşağıdakiler eski kayıtlı durumda bulunmayabilir. */
  now?: NowPlaying | null;
  /** TV Spotify'a bağlı mı (arama açık mı). */
  spotify?: boolean;
  searches?: Record<string, SongSearch>;
  /** Sırada istek yokken çalan Spotify listesi ya da albümü. */
  playlist?: Playlist | null;
  /** Son GM müzik komutunun hatası. */
  error?: string;
}

export interface Playlist {
  uri: string;
  name: string;
  /** Aynı liste yeniden eklenince baştan başlasın. */
  nonce: string;
}

export type MusicControl = 'toggle' | 'next' | 'prev' | 'shuffle' | 'pause';

import type { ReactionEvent } from '../reactions';
import type { TimerId } from './times';
import type { PenaltyMode } from '../penalties';
import type { Penalty } from './penalty';
import type { Award } from './undo';
import type { ListName } from '../questions/library';

export interface FinalState {
  step: number;
  highlights: number[];
  /** İşaretleri Gemini mi seçti. */
  ai: boolean;
}

export interface TvPrefs {
  volume?: number;
  text?: number;
  device?: 'computer' | 'tablet';
  intro?: boolean;
}

export interface HostState {
  code: string;
  theme: ThemeId;
  /** Partinin seçili seviyeleri (en az biri): yeni oyun ve sohbetler bununla başlar, sonra kendi ayarları olur. */
  difficulties: Difficulty[];
  players: Record<string, Player>;
  gmId: string | null;
  game: GameState | null;
  duels: Duel[];
  /** Eski kayıtlı durumda bulunmayabilir. */
  ices?: IceSession[];
  /** İkili başına tanışıklık (anahtar: sıralı iki kimlik); otomatik eşleştirme kullanır. */
  bonds?: Record<string, Bond>;
  timeline: TimelineEvent[];
  summary: Summary | null;
  seq: number;
  final: FinalState | null;
  jukebox: JukeboxState;
  notice: string | null;
  /** Son emoji tepkileri (TV'de uçar). */
  reactions?: ReactionEvent[];
  /** Oyuncu başına son tepki anı. */
  reactedAt?: Record<string, number>;
  /** GM süreyi durdurduysa sayaçların en son ötelendiği an. */
  pausedAt?: number | null;
  /** Son puan hamleleri (geri almak için). */
  awards?: Award[];
  penaltyMode?: PenaltyMode;
  /** Bütün oyunlardaki cezaların zorluğu; oyunların zorluğundan ayrıdır. */
  penaltyLevels?: Difficulty[];
  /** Ekstremde cinsel görevler de çıksın mı; yoksa açık. */
  penaltySpicy?: boolean;
  /** Çıkmış görevler (hemen tekrarlanmasın). */
  penaltySeen?: string[];
  qr?: boolean;
  /** GM partiyi başlattı; öncesinde bekleme odası. */
  partyStarted?: boolean;
  /** GM, TV'deki kurulum ayarlarını geri açtı. */
  tvSettings?: boolean;
  /** TV ekranı tercihleri (GM telefonundan da değişir). */
  tv?: TvPrefs;
  /** Son aralığın cezaları. */
  penalties?: Penalty[];
  /** Düello ceza aralığı: kazanınca +1, kaybedince -1. */
  duelRun?: { played: number; net: Record<string, number> };
  /** GM'in değiştirdiği süreler, saniye. */
  times?: Partial<Record<TimerId, number>>;
}

export function newState(code: string): HostState {
  return {
    code,
    theme: 'neon',
    difficulties: ['soft'],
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
  /** `levels` verilmezse süren oyunun zorluğundan çeker. */
  draw(game: QuestionGame, kind?: TodKind, levels?: Difficulty[]): Promise<Question>;
  knowQuestions?(): { q: string; options: string[] }[];
  lists?(name: ListName): Record<Difficulty, string[]>;
  /** Timeline'daki öne çıkan satır indeksleri; AI yoksa null. */
  pickHighlights?(lines: string[]): Promise<number[] | null>;
  searchTracks?(query: string): Promise<SongResult[]>;
  controlMusic?(action: MusicControl): Promise<void>;
  /** Parçayı Spotify sırasına ekler; `hold` ise çalmayı başlatmaz. */
  queueTrack?(trackId: string, hold: boolean): Promise<void>;
}

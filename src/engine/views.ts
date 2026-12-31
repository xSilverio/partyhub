// Gizli durumdan herkese açık ve oyuncuya özel görünümler.
import type { DuelKind } from '../duels';
import type { EstateView } from '../estate';
import type { GameMode } from '../games';
import type { ReactionEvent } from '../reactions';
import type { Difficulty, GameId, PlayerStatus, ScoreKey, ThemeId, TimelineEvent, TodKind } from '../types';
import type { PerkId } from '../perks';
import { timeOf, type TimerId } from './times';
import type { PenaltyMode } from '../penalties';
import type { Penalty } from './penalty';
import type { DuelRound, HostState, NowPlaying, Playlist, SongSearch, Summary, Track, TvPrefs } from './state';
import { isStarted, levelsOf, penaltyLevelsOf } from './helpers';

export interface Reveal {
  title: string;
  lines: { label: string; names: string[]; win?: boolean }[];
}

/** GM'in ekranında duran adım; bu arada adım değiştiyse geç kalan "sonraki" basışı bir şey atlatmaz. */
export const stepKey = (g: Pick<PublicGame, 'id' | 'round' | 'phase'>) => `${g.id}:${g.round}:${g.phase}`;

/** GM'in "soruyu oyuncular sorsun" tuşu: basılabilir, sıraya alındı, şu an oyuncular soruyor. */
export type AskState = 'open' | 'queued' | 'asking';

export interface PublicGame {
  id: GameId;
  mode?: GameMode;
  round: number;
  phase: string;
  /** Soru soran oyunlarda dolu. */
  ask?: AskState;
  title?: string;
  prompt?: string;
  /** Kartın ana odağı, soru metninden farklıysa (gösterilen cevap, ortak kategori). */
  focus?: string;
  /** Seçilen tür; seçim yapılana kadar boş. */
  kind?: TodKind;
  /** Sorunun hakkında olduğu ya da sonucun gösterdiği oyuncu (hedef, açıklanan yazar, infaz adayı, ilk bilen). */
  subjectId?: string;
  /** Sahnede asıl oyuncunun yanındakiler: anlatanın takımı, görev eşi, köy halkı. Gizli bilgi taşımaz. */
  crew?: string[];
  /** Bu turda oylanan oyuncular (Tıpkısının Aynısı). */
  rivals?: string[];
  /** Oylananların yalnızca bu oyun için yaptığı karakterler; oylama açılınca görünür. */
  looks?: Record<string, string>;
  /** Turnuvanın adımları ve sıradaki. */
  steps?: { names: string[]; at: number };
  /** Takımlı oyunlarda skor; `turn` sıradaki takım. */
  teams?: { name: string; score: number; turn?: boolean }[];
  /** Herkese açık şıklar (kimin neyi seçtiği değil). */
  choices?: string[];
  source?: string;
  /** Ekrandaki sorunun puan çarpanı. */
  x?: number;
  activeId?: string;
  /** Cevap veren / beklenen sayısı; seçim içeriği asla açıklanmaz. */
  progress?: { done: number; total: number };
  reveal?: Reveal;
  deadline?: number;
  /** Süre dolunca kendiliğinden sıradakine geçilir. */
  auto?: boolean;
  paused?: boolean;
  /** Durdurulmuşken kalan saniye. */
  left?: number;
  alive?: string[];
  /** Cevap verenler (ne seçtikleri değil). Gizli rol ya da yazar ele verilecekse boş bırakılır. */
  answered?: string[];
  /** Bu oyunda kazanılan puanlar. */
  gained?: Record<string, number>;
  /** Monopoly tahtası; hepsi herkese açıktır. */
  estate?: EstateView;
}

export interface Action {
  command: 'act' | 'duel_respond' | 'duel_pick' | 'ice_respond';
  title: string;
  options: { value: string; label: string; icon?: string; avatar?: string }[];
  /** Seçenek yerine yazıyla cevap. */
  input?: { placeholder: string; max: number };
  selected?: string;
}

export interface PrivateGame {
  action?: Action;
  role?: { name: string; desc: string; info?: string[] };
  info?: string[];
  /** Yalnızca görmesi gereken telefona giden kelime kartı. `telling` false ise rakip takımın kopyası. */
  card?: { word: string; banned?: string[]; level?: Difficulty; telling: boolean };
  /** Oyuncunun bu oyun için gönderdiği kendi karakteri. */
  look?: string;
  /** Refleks düellosu: telefon kendi ekranında ölçer. */
  reflex?: { key: string; round: number; wait: number };
  /** Oyuncunun takımı. */
  team?: string;
}

export interface PublicDuel {
  id: string;
  a: string;
  b: string;
  status: 'pending' | 'picking' | 'done';
  winnerId: string | null;
  picks?: Record<string, string>;
  kind: DuelKind;
  rounds: number;
  round: number;
  wins: Record<string, number>;
  /** Son biten tur; süren turun seçimleri burada yoktur. */
  last?: DuelRound;
}

export interface PublicFinal {
  step: number;
  ai: boolean;
  breakdowns: { game: ScoreKey; rows: { name: string; points: number }[] }[];
  duels: { name: string; points: number }[];
  awards: { icon: string; title: string; names: string[]; detail: string }[];
  timeline: TimelineEvent[];
  podium: { name: string; score: number }[];
}

export interface PublicView {
  code: string;
  theme: ThemeId;
  /** Süren oyunun zorluğu; oyun yoksa sıradaki oyununki. */
  difficulties: Difficulty[];
  gmId: string | null;
  players: { id: string; name: string; online: boolean; avatar?: string }[];
  game: PublicGame | null;
  duels: PublicDuel[];
  /** Aktif Ice Breaker ikilileri; sorular burada yer almaz. */
  ices: { id: string; a: string; b: string; pending?: boolean }[];
  summary: Summary | null;
  jukebox: { queue: Track[]; current: Track | null; library: string[]; now: NowPlaying | null; spotify: boolean; playlist: Playlist | null; error: string };
  final: PublicFinal | null;
  notice: string | null;
  reactions: ReactionEvent[];
  /** Geçerli süreler, saniye. */
  times: Record<TimerId, number>;
  penaltyMode: PenaltyMode;
  penaltyLevels: Difficulty[];
  penaltySpicy: boolean;
  penalties: Penalty[];
  /** GM karekodu sağ sütunda açtı. */
  qr: boolean;
  /** GM partiyi başlattı; false iken bekleme odası. */
  started: boolean;
  tvSettings: boolean;
  tv: TvPrefs;
  /** Yayınlandığı anda TV saati. */
  at?: number;
}

export interface PrivateView {
  id: string;
  name: string;
  status: PlayerStatus;
  isGm: boolean;
  score: number;
  avatar?: string;
  perk?: PerkId;
  /** Parti başladıktan sonra avantaj değiştirilemez. */
  perkLocked?: boolean;
  breakdown: Partial<Record<ScoreKey, number>>;
  /** Yalnızca GM: geri alınabilecek son puanlar. */
  undo?: string;
  game?: PrivateGame;
  duel?: PrivateGame;
  ice?: { partner: string; question: string; round: number; difficulties: Difficulty[] };
  /** Gelen ya da gönderilip cevap bekleyen Ice Breaker isteği. */
  iceInvite?: PrivateGame;
  /** Oyuncunun son Spotify araması. */
  search?: SongSearch;
}

export function basePublic(s: HostState, presence: Record<string, number>, offlineAfter: number): PublicView {
  return {
    code: s.code,
    theme: s.theme,
    difficulties: levelsOf(s),
    gmId: s.gmId,
    players: Object.values(s.players)
      .filter((p) => p.status === 'active')
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => ({ id: p.id, name: p.name, online: (presence[p.id] ?? Infinity) < offlineAfter, avatar: p.avatar })),
    game: null,
    duels: [],
    ices: [],
    summary: s.summary,
    jukebox: {
      queue: s.jukebox.queue,
      current: s.jukebox.current,
      library: s.jukebox.library,
      now: s.jukebox.now ?? null,
      spotify: !!s.jukebox.spotify,
      playlist: s.jukebox.playlist ?? null,
      error: s.jukebox.error ?? '',
    },
    final: null,
    notice: s.notice,
    reactions: s.reactions ?? [],
    penaltyMode: s.penaltyMode ?? 'mix',
    penaltyLevels: penaltyLevelsOf(s),
    penaltySpicy: s.penaltySpicy !== false,
    penalties: s.penalties ?? [],
    qr: !!s.qr,
    started: isStarted(s),
    tvSettings: !!s.tvSettings,
    tv: s.tv ?? {},
    times: { taboo: timeOf(s, 'taboo'), charades: timeOf(s, 'charades'), lookalike: timeOf(s, 'lookalike'), day: timeOf(s, 'day') },
  };
}

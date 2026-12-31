import { perkBonus } from '../perks';
import { award, levelMultiplier, points } from '../score';
import { DIFFICULTIES, type Difficulty, type Player, type ScoreKey, type Stat } from '../types';
import type { Ctx, HostState } from './state';
import { record } from './undo';

/** TV'deki host arayüzünden gelen komutların kimliği (GM yetkili). */
export const isStarted = (s: HostState) => !!s.partyStarted || !!s.game || !!s.final || s.timeline.some((e) => e.type === 'game_start');

export const HOST_ID = 'host';

export const activePlayers = (s: HostState): Player[] =>
  Object.values(s.players).filter((p) => p.status === 'active').sort((a, b) => a.joinedAt - b.joinedAt);

export const isGm = (s: HostState, id: string) => id === HOST_ID || id === s.gmId;

export const bondKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
/** İkilinin tanışıklık kaydı; yoksa oluşturulur. */
export const bondOf = (s: HostState, a: string, b: string) => ((s.bonds ??= {})[bondKey(a, b)] ??= { met: 0, hit: 0, total: 0 });

/** Süren oyunun zorluğu; oyun yoksa partinin ayarı. */
export const levelsOf = (s: HostState): Difficulty[] => s.game?.difficulties ?? s.difficulties;

/** Cezaların zorluğu oyunlarınkinden ayrıdır; GM seçmediyse hafif. */
export const penaltyLevelsOf = (s: HostState): Difficulty[] => s.penaltyLevels ?? ['soft'];

/** Seviyeyi açar ya da kapatır; en az bir seviye seçili kalır, tanınmayan değer bir şey değiştirmez. */
export function toggleLevel(levels: Difficulty[], value: string): Difficulty[] {
  const next = DIFFICULTIES.filter((d) => levels.includes(d) !== (d === value));
  return next.length ? next : levels;
}

export const nameOf = (s: HostState, id: string) => s.players[id]?.name ?? '?';

export function log(ctx: Ctx, type: string, text: string, highlight = false): void {
  ctx.state.timeline.push({ at: ctx.now, type, text, ...(highlight ? { highlight } : {}) });
}

export function bump(ctx: Ctx, id: string, stat: Stat, by = 1): void {
  const player = ctx.state.players[id];
  if (player && by > 0) (player.stats ??= {})[stat] = (player.stats[stat] ?? 0) + by;
}

/** Çarpanlı puan verir ve oyun oturumu toplamına işler. `multiplier` sorunun kendi çarpanıdır. */
export function give(ctx: Ctx, id: string, key: ScoreKey, multiplier = levelMultiplier(levelsOf(ctx.state)), asPartner = false): void {
  const player = ctx.state.players[id];
  if (!player || player.status !== 'active') return;
  // avantaj puanı, verilmeden önceki duruma bakar (son sırada mı, bu oyunda ilk puan mı)
  const bonus = perkBonus(ctx, player, key, points(key, multiplier), asPartner);
  let p = award(player, key, multiplier);
  if (p && bonus) {
    player.score += bonus;
    player.breakdown[key]! += bonus;
    p += bonus;
  }
  if (p) record(ctx, { id, key, points: p });
  const game = ctx.state.game;
  if (p && game && game.id === key) game.gained[id] = (game.gained[id] ?? 0) + p;
}

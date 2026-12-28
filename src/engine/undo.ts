// GM'in yanlış basışı düzeltmesi: aynı hamlede verilen puanlar tek kayıttır, son kayıt geri alınabilir.
import { log, nameOf } from './helpers';
import type { Ctx, HostState } from './state';
import type { GameId, ScoreKey } from '../types';

export interface Grant {
  id: string;
  key: ScoreKey;
  points: number;
}

export interface Award {
  grants: Grant[];
  /** Puanın verildiği oyun oturumu. */
  game?: { id: GameId; seq: number };
}

const KEEP = 10;
/** Her komut ve tik kendi `Ctx` nesnesiyle çalışır. */
const current = new WeakMap<Ctx, Award>();

export function record(ctx: Ctx, grant: Grant): void {
  let entry = current.get(ctx);
  if (!entry) {
    const game = ctx.state.game;
    entry = { grants: [], ...(game ? { game: { id: game.id, seq: ctx.state.seq } } : {}) };
    current.set(ctx, entry);
    ctx.state.awards = [...(ctx.state.awards ?? []), entry].slice(-KEEP);
  }
  entry.grants.push(grant);
}

/** "Ada +10, Bora +5"; geri alınacak puan yoksa boş. */
export function describeLast(state: HostState): string {
  const sum = new Map<string, number>();
  for (const g of state.awards?.at(-1)?.grants ?? []) sum.set(g.id, (sum.get(g.id) ?? 0) + g.points);
  return [...sum].map(([id, p]) => `${nameOf(state, id)} +${p}`).join(', ');
}

export function undoLast(ctx: Ctx): void {
  const { state } = ctx;
  const text = describeLast(state);
  const entry = state.awards?.pop();
  if (!entry) return;
  // Oturum numarası yalnızca oyun bitince artar: eşitse oyun hâlâ sürüyor.
  const running = entry.game && state.game?.id === entry.game.id && state.seq === entry.game.seq ? state.game : null;
  const ended = entry.game && state.summary?.game === entry.game.id && state.summary.seq === entry.game.seq + 1 ? state.summary : null;
  for (const { id, key, points } of entry.grants) {
    const player = state.players[id];
    if (!player) continue;
    player.score = Math.max(0, player.score - points);
    const left = (player.breakdown[key] ?? 0) - points;
    if (left > 0) player.breakdown[key] = left;
    else delete player.breakdown[key];
    if (running?.gained[id]) running.gained[id] = Math.max(0, running.gained[id]! - points);
    const row = ended?.rows.find((r) => r.id === id);
    if (row) row.points = Math.max(0, row.points - points);
  }
  log(ctx, 'undo', `GM puanı geri aldı: ${text}.`);
}

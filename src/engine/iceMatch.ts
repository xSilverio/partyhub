// Ice Breaker otomatik eşleştirme: rastgele, birbirini az tanıyanlar ya da henüz eşleşmeyenler.
import { bondKey } from './helpers';
import type { Ctx } from './state';

export const MATCH_MODES = {
  random: '🎲 Rastgele',
  strangers: '🕵️ Az tanışanlar',
  fresh: '✨ Henüz eşleşmeyenler',
} as const;

export type MatchMode = keyof typeof MATCH_MODES;
export const isMatchMode = (v: string): v is MatchMode => Object.hasOwn(MATCH_MODES, v);

/** Düşük olan önce eşleşir. Rastgelelik eşitlikleri bozar. */
function cost(ctx: Ctx, a: string, b: string, mode: MatchMode, avoid: Set<string>): number {
  const bond = ctx.state.bonds?.[bondKey(a, b)];
  const noise = ctx.rng();
  // Hemen önceki eş ancak başka seçenek yoksa gelir.
  const repeat = avoid.has(bondKey(a, b)) ? 1e6 : 0;
  if (mode === 'random') return repeat + noise;
  const met = bond?.met ?? 0;
  if (mode === 'fresh') return repeat + met * 10 + noise;
  // Tahmin verisi yoksa ikili "yarı yarıya tanışıyor" sayılır; her Ice Breaker tanışıklığı artırır.
  const known = bond?.total ? (100 * bond.hit) / bond.total : 50;
  return repeat + known + met * 40 + noise;
}

export function pickPartner(ctx: Ctx, id: string, others: string[], mode: MatchMode): string | null {
  const ranked = others.map((o) => ({ o, c: cost(ctx, id, o, mode, new Set()) })).sort((x, y) => x.c - y.c);
  return ranked[0]?.o ?? null;
}

/** En ucuz ikiliden başlayarak eşler; tek sayıda oyuncuda biri `left` olur. */
export function matchPairs(ctx: Ctx, ids: string[], mode: MatchMode, avoid: Set<string>) {
  const all = ids.flatMap((a, i) => ids.slice(i + 1).map((b) => ({ a, b, c: cost(ctx, a, b, mode, avoid) }))).sort((x, y) => x.c - y.c);
  const taken = new Set<string>();
  const pairs: [string, string][] = [];
  for (const { a, b } of all) {
    if (taken.has(a) || taken.has(b)) continue;
    taken.add(a).add(b);
    pairs.push([a, b]);
  }
  return { pairs, left: ids.find((id) => !taken.has(id)) ?? null };
}

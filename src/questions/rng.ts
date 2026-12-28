export type Rng = () => number;

export function shuffle<T>(list: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Kullanılmamışlardan rastgele seçer; hepsi tükendiyse havuz baştan açılır. */
export function pickFresh(pool: readonly string[], used: Set<string>, rng: Rng = Math.random): string | null {
  if (pool.length === 0) return null;
  let fresh = pool.filter((x) => !used.has(x));
  if (fresh.length === 0) {
    pool.forEach((x) => used.delete(x));
    fresh = [...pool];
  }
  return fresh[Math.floor(rng() * fresh.length)]!;
}

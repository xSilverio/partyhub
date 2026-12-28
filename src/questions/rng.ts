export type Rng = () => number;

export function shuffle<T>(list: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Metni kullanılmamış olanlardan rastgele seçer; hepsi tükendiyse havuz baştan açılır. */
export function pickFresh<T extends { text: string }>(pool: readonly T[], used: Set<string>, rng: Rng = Math.random): T | null {
  if (pool.length === 0) return null;
  let fresh = pool.filter((q) => !used.has(q.text));
  if (fresh.length === 0) {
    pool.forEach((q) => used.delete(q.text));
    fresh = [...pool];
  }
  return fresh[Math.floor(rng() * fresh.length)]!;
}

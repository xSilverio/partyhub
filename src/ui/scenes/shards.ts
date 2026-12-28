// Buz bloğunu çarpma noktasından dışa doğru parçalara böler.
export type Point = [number, number];

export interface Shard {
  points: Point[];
  /** Parçanın fırlayacağı yer değiştirme ve dönüş. */
  dx: number;
  dy: number;
  spin: number;
}

const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export function makeShards(outline: Point[], impact: Point): { shards: Shard[]; cracks: Point[][] } {
  // Sabit "rastgelelik": sahne her seferinde aynı kırılır.
  const jitter = (i: number) => ((i * 37) % 11) / 11;
  const mid = outline.map((p, i) => lerp(impact, p, 0.36 + jitter(i) * 0.28));
  const shard = (points: Point[], i: number, force: number): Shard => {
    const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
    const cy = points.reduce((s, p) => s + p[1], 0) / points.length;
    const len = Math.hypot(cx - impact[0], cy - impact[1]) || 1;
    return {
      points,
      dx: Math.round(((cx - impact[0]) / len) * force * (0.7 + jitter(i))),
      dy: Math.round(((cy - impact[1]) / len) * force * (0.7 + jitter(i + 3)) + 160),
      spin: Math.round((jitter(i + 5) - 0.5) * 540),
    };
  };
  const shards: Shard[] = [];
  outline.forEach((p, i) => {
    const j = (i + 1) % outline.length;
    shards.push(shard([impact, mid[i]!, mid[j]!], i, 760));
    shards.push(shard([mid[i]!, p, outline[j]!, mid[j]!], i + 7, 620));
  });
  return { shards, cracks: outline.map((p, i) => [impact, mid[i]!, p]) };
}

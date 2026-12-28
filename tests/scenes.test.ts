import { describe, expect, it } from 'vitest';
import { makeShards, type Point } from '../src/ui/scenes/shards';

describe('buz parçaları', () => {
  it('her kenar için iç ve dış parça; dışa doğru fırlar', () => {
    const square: Point[] = [[0, 0], [100, 0], [100, 100], [0, 100]];
    const { shards, cracks } = makeShards(square, [50, 50]);
    expect(shards).toHaveLength(8);
    expect(cracks).toHaveLength(4);
    const right = shards[2]!; // sağ kenarın iç parçası
    expect(right.dx).toBeGreaterThan(0);
  });
});

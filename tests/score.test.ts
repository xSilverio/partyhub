import { describe, expect, it } from 'vitest';
import { award, points } from '../src/score';
import type { Player } from '../src/types';

const player = (): Player => ({ id: 'a', name: 'A', status: 'active', joinedAt: 0, score: 0, breakdown: {} });

describe('skor', () => {
  it('taban * zorluk çarpanı', () => {
    expect(points('nhie', 1)).toBe(10);
    expect(points('truth_or_dare', 1.5)).toBe(23);
    expect(points('duel', 3)).toBe(30);
  });
  it('ice breaker puansız', () => {
    const p = player();
    expect(award(p, 'ice_breaker', 3)).toBe(0);
    expect(p.score).toBe(0);
    expect(p.breakdown).toEqual({});
  });
  it('kırılım tutar', () => {
    const p = player();
    award(p, 'nhie', 2);
    award(p, 'duel', 1);
    expect(p.score).toBe(30);
    expect(p.breakdown).toEqual({ nhie: 20, duel: 10 });
  });
});

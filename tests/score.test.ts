import { describe, expect, it } from 'vitest';
import { award, points } from '../src/score';
import type { Player } from '../src/types';

const player = (): Player => ({ id: 'a', name: 'A', status: 'active', joinedAt: 0, score: 0, breakdown: {} });

describe('skor', () => {
  it('taban * zorluk çarpanı', () => {
    expect(points('nhie', 'soft')).toBe(10);
    expect(points('truth_or_dare', 'medium')).toBe(23);
    expect(points('duel', 'extreme')).toBe(30);
  });
  it('ice breaker puansız', () => {
    const p = player();
    expect(award(p, 'ice_breaker', 'extreme')).toBe(0);
    expect(p.score).toBe(0);
    expect(p.breakdown).toEqual({});
  });
  it('kırılım tutar', () => {
    const p = player();
    award(p, 'nhie', 'bold');
    award(p, 'duel', 'soft');
    expect(p.score).toBe(30);
    expect(p.breakdown).toEqual({ nhie: 20, duel: 10 });
  });
});

import { describe, expect, it } from 'vitest';
import { PARTY_MAX, partyStore } from '../src/engine/parties';
import { newState } from '../src/engine/state';
import { memoryKV } from './helpers';

describe('parti kayıtları', () => {
  it('birden çok parti; en son kullanılan başta; silinebilir', () => {
    const store = partyStore(memoryKV());
    const a = store.create(1);
    const b = store.create(2);
    expect(a).not.toBe(b);
    expect(store.list().map((p) => p.state.code)).toEqual([b, a]);
    store.remove(b);
    expect(store.list().map((p) => p.state.code)).toEqual([a]);
  });

  it('eski tek partili kayıt taşınır', () => {
    const kv = memoryKV();
    kv.setItem('ph.host', JSON.stringify({ hostToken: 't'.repeat(32), state: newState('ABCD') }));
    expect(partyStore(kv).get('ABCD')!.hostToken).toBe('t'.repeat(32));
    expect(kv.getItem('ph.host')).toBeNull();
  });

  it('sınır aşılınca en eski parti düşer', () => {
    const store = partyStore(memoryKV());
    const first = store.create(1);
    for (let i = 2; i <= PARTY_MAX + 1; i++) store.create(i);
    expect(store.list()).toHaveLength(PARTY_MAX);
    expect(store.get(first)).toBeNull();
  });
});

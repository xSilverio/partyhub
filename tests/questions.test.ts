import { describe, expect, it, vi } from 'vitest';
import { aiKeyStore, KEY_TTL_MS } from '../src/questions/ai';
import { jsonPool, questionProvider } from '../src/questions/provider';
import { STOCK_SIZE, stockStore } from '../src/questions/stock';
import { DIFFICULTIES } from '../src/types';
import { memoryKV } from './helpers';

describe('soru bankası', () => {
  it('her oyun ve zorlukta en az 5 soru', () => {
    for (const d of DIFFICULTIES) {
      for (const g of ['nhie', 'most_likely', 'ice_breaker'] as const) expect(jsonPool(g, d).length).toBeGreaterThanOrEqual(STOCK_SIZE);
      for (const k of ['truth', 'dare'] as const) expect(jsonPool('truth_or_dare', d, k).length).toBeGreaterThanOrEqual(STOCK_SIZE);
    }
  });
});

describe('sağlayıcı', () => {
  it('önce stok, sonra AI, sonra JSON', async () => {
    const stock = stockStore(memoryKV());
    stock.push('nhie:soft', ['stoktaki soru']);
    const gen = vi.fn(async () => ['ai bir', 'ai iki']);
    let on = true;
    const p = questionProvider({ stock, ai: () => (on ? gen : null) });
    expect(await p.next('nhie', 'soft')).toEqual({ text: 'stoktaki soru', source: 'stock' });
    await p.prestack('nhie', 'soft');
    expect(stock.size('nhie:soft')).toBe(STOCK_SIZE);
    stock.clear();
    expect(await p.next('nhie', 'soft')).toEqual({ text: 'ai bir', source: 'ai' });
    on = false;
    stock.clear();
    const q = await p.next('nhie', 'soft');
    expect(q.source).toBe('json');
    expect(jsonPool('nhie', 'soft')).toContain(q.text);
  });
  it('AI hata verirse JSON', async () => {
    const p = questionProvider({ stock: stockStore(memoryKV()), ai: () => async () => Promise.reject(new Error('x')) });
    expect((await p.next('truth_or_dare', 'bold', 'dare')).source).toBe('json');
  });
  it('API anahtarı süreli', () => {
    let t = 0;
    const k = aiKeyStore(memoryKV(), () => t);
    k.set('abc');
    expect(k.get()).toBe('abc');
    t = KEY_TTL_MS;
    expect(k.get()).toBeNull();
  });
});

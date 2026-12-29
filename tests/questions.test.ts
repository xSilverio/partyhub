import { describe, expect, it, vi } from 'vitest';
import { aiKeyStore, KEY_TTL_MS } from '../src/questions/ai';
import { libraryStore, parseLibrary } from '../src/questions/library';
import { parseQuestions } from '../src/questions/ai';
import { jsonPool, promptFor, questionProvider } from '../src/questions/provider';
import { STOCK_SIZE, stockStore } from '../src/questions/stock';
import { LEVEL_TIERS } from '../src/score';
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
    stock.push('nhie:soft', [{ text: 'stoktaki soru', x: 0.8 }]);
    const gen = vi.fn(async () => [{ text: 'ai bir', x: 2.5 }, { text: 'ai iki', x: 0.8 }]);
    let on = true;
    const p = questionProvider({ stock, ai: () => (on ? gen : null) });
    expect(await p.next('nhie', 'soft')).toEqual({ text: 'stoktaki soru', x: 0.8, source: 'stock' });
    await p.prestack('nhie', 'soft');
    expect(stock.size('nhie:soft')).toBe(STOCK_SIZE);
    stock.clear();
    expect(await p.next('nhie', 'soft')).toEqual({ text: 'ai bir', x: 1, source: 'ai' });
    on = false;
    stock.clear();
    const q = await p.next('nhie', 'soft');
    expect(q.source).toBe('json');
    expect(jsonPool('nhie', 'soft').map((i) => i.text)).toContain(q.text);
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

describe('çarpan ve seviye', () => {
  it('AI çarpanı en yakın kademeye çekilir, eksikse seviye çarpanı', () => {
    const out = parseQuestions([{ text: 'çok kolay', x: 0.1 }, { text: 'çok zor', x: 9 }, { text: 'çarpansız' }, 'düz metin', { x: 2 }], 1.6);
    expect(out.map((q) => q.x)).toEqual([0.8, 2, 1.6, 1.6]);
  });
  it('AI metnindeki tür etiketi atılır, içinde kod kalan metin kullanılmaz', () => {
    const texts = ['truth:: En son ne zaman ağladın?', '@ dare:: Seçilen kişiye sarıl.', 'dare: @Seçilen kişiye el salla.', '[truth] - Neden geldin?', 'Cesaret: Şarkı söyle.', 'soft/truth: Kaç yaşındasın?', 'Soru sormayı sever misin?', 'Bir soru: neden?', 'Şunu yap: truth::x'];
    expect(parseQuestions(texts, 1).map((q) => [q.text, !!q.partner])).toEqual([
      ['En son ne zaman ağladın?', false], ['Seçilen kişiye sarıl.', true], ['Seçilen kişiye el salla.', true], ['Neden geldin?', false],
      ['Şarkı söyle.', false], ['Kaç yaşındasın?', false], ['Soru sormayı sever misin?', false], ['Bir soru: neden?', false],
    ]);
  });
  it('cinsellik yalnızca ekstrem isteminde', () => {
    expect(promptFor('nhie', 'extreme', 'truth', 5)).toContain('cinsellik konulu');
    expect(promptFor('truth_or_dare', 'extreme', 'dare', 5)).toContain('istemezsen pas');
    for (const d of ['soft', 'medium', 'bold'] as const) expect(promptFor('nhie', d, 'truth', 5)).toContain('Cinsel içerik olmasın');
  });
  it('her sorunun çarpanı kendi seviyesinin kademesinde', () => {
    for (const d of DIFFICULTIES)
      for (const [game, kind] of [['nhie'], ['most_likely'], ['ice_breaker'], ['truth_or_dare', 'truth'], ['truth_or_dare', 'dare']] as const)
        for (const q of jsonPool(game, d, kind)) expect(LEVEL_TIERS[d], q.text).toContain(q.x);
  });
});

describe('kütüphane içe/dışa aktarma', () => {
  it('dışa aktarılan dosya düzenlenip geri yüklenir', () => {
    const store = libraryStore(memoryKV());
    const file = JSON.parse(store.export());
    file.nhie.soft = { '0.8': ['Ben hiç test yazmadım.'] };
    store.import(JSON.stringify(file));
    expect(jsonPool('nhie', 'soft', 'truth', store)).toEqual([{ text: 'Ben hiç test yazmadım.', x: 0.8 }]);
    store.reset();
    expect(jsonPool('nhie', 'soft', 'truth', store).length).toBeGreaterThan(5);
  });
  it('önceki sürümün dışa aktardığı dosya da okunur', () => {
    const old = parseLibrary('{"games":{"nhie":{"items":{"soft":["düz soru",{"text":"çarpanlı","x":0.8}]}}},"know":[{"q":"s?","options":["a","b","c","d"]}]}');
    expect(old.pools.nhie.soft.truth).toEqual([{ text: 'düz soru', x: 1 }, { text: 'çarpanlı', x: 0.8 }]);
    expect(old.know).toEqual([{ q: 's?', options: ['a', 'b', 'c', 'd'] }]);
  });
  it('bozuk dosya reddedilir, eksik bölümler hazır kütüphaneden gelir', () => {
    expect(() => parseLibrary('yanlış')).toThrow('JSON');
    expect(() => parseLibrary('{"nhie":{"soft":{"1":[5]}}}')).toThrow('nhie.soft');
    expect(() => parseLibrary('{"nhie":{"soft":{"kolay":["a"]}}}')).toThrow('nhie.soft');
    expect(() => parseLibrary('{}')).toThrow('bölüm');
    expect(parseLibrary('{"know":[]}').know.length).toBeGreaterThan(40);
  });
});

describe('anahtarsız kullanım', () => {
  it('her listeden hazır soru gelir ve art arda tekrar etmez', async () => {
    const p = questionProvider({ stock: stockStore(memoryKV()), ai: () => null });
    for (const d of DIFFICULTIES)
      for (const [game, kind] of [['nhie'], ['most_likely'], ['ice_breaker'], ['truth_or_dare', 'truth'], ['truth_or_dare', 'dare']] as const) {
        const texts = new Set<string>();
        for (let i = 0; i < 6; i++) {
          const q = await p.next(game, d, kind);
          expect(q.text).not.toBe('Soru bulunamadı.');
          texts.add(q.text);
        }
        expect(texts.size).toBe(6);
      }
  });
});

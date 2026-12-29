import { describe, expect, it } from 'vitest';
import { BASE_LIBRARY, parseLibrary, serializeLibrary } from '../src/questions/library';
import { DIFFICULTIES } from '../src/types';
import { party } from './engine';

describe('Kim Yazdı zorlukları', () => {
  it('her seviyede 125 farklı soru var ve dışa aktarımda korunur', () => {
    for (const d of DIFFICULTIES) expect(new Set(BASE_LIBRARY.whoWrote[d]).size).toBe(125);
    expect(parseLibrary(serializeLibrary(BASE_LIBRARY)).whoWrote).toEqual(BASE_LIBRARY.whoWrote);
  });

  it('soru seçili zorluktan gelir', async () => {
    const p = party(['Ada', 'Bora']);
    await p.ready;
    await p.send('Ada', 'toggle_difficulty', 'extreme');
    await p.send('Ada', 'toggle_difficulty', 'soft');
    await p.send('Ada', 'start_game', 'whowrote');
    const game = p.views().pub.game!;
    expect(BASE_LIBRARY.whoWrote.extreme).toContain(game.prompt);
    expect(game.x).toBe(2);
  });
});

describe('emoji tepkisi', () => {
  it('yalnızca bilinen tepkiler, bekleme süresiyle', async () => {
    const p = party(['Ada']);
    await p.ready;
    await p.send('Ada', 'react', 'heart');
    await p.send('Ada', 'react', 'flame');
    await p.send('Ada', 'react', 'yok');
    expect(p.views().pub.reactions.map((e) => e.r)).toEqual(['heart']);
    await p.advance(1500);
    await p.send('Ada', 'react', 'flame');
    expect(p.views().pub.reactions.map((e) => e.n)).toEqual([1, 2]);
  });
});

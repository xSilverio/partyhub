import { describe, expect, it } from 'vitest';
import { party } from './engine';

const names = ['Ada', 'Bora', 'Cem'];

/** Beş soruluk Ben Hiç aralığı: Ada hep "yaptım", Cem hiç. */
async function nhie(mode?: string, questions = 5) {
  const p = party(names);
  await p.ready;
  if (mode) await p.send('Ada', 'set_penalty', mode);
  await p.send('Ada', 'start_game', 'nhie');
  for (let q = 1; q <= questions; q++) {
    await p.send('Ada', 'act', 'yes');
    await p.send('Bora', 'act', q === 1 ? 'yes' : 'no');
    await p.send('Cem', 'act', 'no');
    if (q < questions) await p.send('Ada', 'next');
  }
  return p;
}

describe('cezalar', () => {
  it('aralık dolunca en iyiye ve en kötüye verilir, sonraki soruda silinir', async () => {
    expect((await nhie('shot', 4)).views().pub.penalties).toEqual([]);
    const p = await nhie('shot');
    expect(p.views().pub.penalties).toMatchObject([{ name: 'Ada', best: true }, { name: 'Cem', best: false }]);
    await p.send('Ada', 'next');
    expect(p.views().pub.penalties).toEqual([]);
  });

  it('GM kapatınca ceza yok; GM olmayan değiştiremez', async () => {
    expect((await nhie('off')).views().pub.penalties).toEqual([]);
    const p = await nhie();
    await p.send('Bora', 'set_penalty', 'off');
    expect(p.views().pub.penaltyMode).toBe('mix');
  });

  it('herkes eşitse ceza çıkmaz', async () => {
    const p = party(names);
    await p.ready;
    await p.send('Ada', 'start_game', 'nhie');
    for (let q = 1; q <= 5; q++) {
      for (const n of names) await p.send(n, 'act', 'yes');
      if (q < 5) await p.send('Ada', 'next');
    }
    expect(p.views().pub.penalties).toEqual([]);
  });

  it('1v1: üç maçta bir en iyi ve en kötü', async () => {
    const p = party(names);
    await p.ready;
    for (let i = 0; i < 3; i++) {
      expect(p.views().pub.penalties).toEqual([]);
      await p.send('Ada', 'duel_challenge', 'Bora');
      await p.send('Bora', 'duel_respond', 'accept');
      await p.send('Ada', 'duel_pick', 'rock');
      await p.send('Bora', 'duel_pick', 'scissors');
    }
    expect(p.views().pub.penalties).toMatchObject([{ name: 'Ada', best: true }, { name: 'Bora', best: false }]);
  });
});

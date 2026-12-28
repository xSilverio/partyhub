import { describe, expect, it } from 'vitest';
import { party } from './engine';

async function start(game: string) {
  const p = party(['a', 'b']);
  await p.ready;
  p.roll = 0.9; // %25'lik dilim
  await p.send('a', 'start_game', game);
  return p;
}

describe('oyuncuların belirlediği soru', () => {
  it('cesarette GM çarpanı girer, sonra oyuncu yaptım/yapmadım der', async () => {
    const p = await start('truth_or_dare');
    await p.send('a', 'act', 'dare');
    expect(p.views().pub.game!.prompt).toContain('oyuncular belirliyor');
    expect(p.views().pub.game!.x).toBeUndefined();
    await p.send('b', 'act', '2'); // GM değil
    await p.send('a', 'act', '7'); // kademe değil
    expect(p.views().pub.game!.phase).toBe('score');
    await p.send('a', 'act', '1.6');
    expect(p.views().privates.a!.game!.action!.options!.map((o) => o.label)).toEqual(['Yaptım', 'Yapmadım']);
    await p.send('a', 'act', 'done');
    expect(p.state.players.a!.score).toBe(24);
  });
  it('Ben Hiç: çarpandan sonra herkes cevaplar', async () => {
    const p = await start('nhie');
    expect(p.views().privates.b!.game!.action).toBeUndefined();
    await p.send('a', 'act', '2');
    await p.send('a', 'act', 'yes');
    await p.send('b', 'act', 'no');
    expect([p.state.players.a!.score, p.state.players.b!.score]).toEqual([20, 0]);
  });
  it('GM geçerse yerine havuzdan soru gelir', async () => {
    const p = await start('nhie');
    await p.send('a', 'next');
    expect(p.views().pub.game!.phase).toBe('answer');
  });
});

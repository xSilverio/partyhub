import { describe, expect, it } from 'vitest';
import { party } from './engine';

const names = ['Ada', 'Bora', 'Cem', 'Deniz'];

async function lobby() {
  const p = party(names);
  await p.ready;
  return p;
}

describe('puan geri alma', () => {
  it('son hamlenin bütün puanlarını geri alır, yalnızca GM', async () => {
    const p = await lobby();
    await p.send('Ada', 'start_game', 'nhie');
    for (const n of names) await p.send(n, 'act', 'yes');
    expect(p.state.players.Bora!.score).toBeGreaterThan(0);
    expect(p.views().privates.Ada!.undo).toContain('Bora +');
    expect(p.views().privates.Bora!.undo).toBeUndefined();
    await p.send('Bora', 'undo_points');
    expect(p.state.players.Bora!.score).toBeGreaterThan(0);
    await p.send('Ada', 'undo_points');
    for (const n of names) expect(p.state.players[n]!.score).toBe(0);
    expect(p.state.game!.gained.Bora).toBe(0);
    expect(p.views().privates.Ada!.undo).toBeUndefined();
  });

  it('oyun bittikten sonra özet de düzelir', async () => {
    const p = await lobby();
    await p.send('Ada', 'start_game', 'nhie');
    for (const n of names) await p.send(n, 'act', 'yes');
    await p.send('Ada', 'end_game');
    await p.send('Ada', 'undo_points');
    expect(p.state.summary!.rows.every((r) => r.points === 0)).toBe(true);
  });
});

describe('süre ayarı', () => {
  it('seçilen süre sıradaki turda geçerli, geçersiz değer yok sayılır', async () => {
    const p = await lobby();
    await p.send('Ada', 'set_time', 'taboo:30');
    await p.send('Ada', 'set_time', 'taboo:7');
    await p.send('Bora', 'set_time', 'taboo:120');
    expect(p.views().pub.times.taboo).toBe(30);
    await p.send('Ada', 'start_game', 'taboo');
    const describer = p.views().pub.game!.activeId!;
    await p.send(describer, 'act', 'start');
    await p.advance(29000);
    expect(p.views().pub.game!.phase).toBe('play');
    await p.advance(1000);
    expect(p.views().pub.game!.phase).toBe('result');
  });
});

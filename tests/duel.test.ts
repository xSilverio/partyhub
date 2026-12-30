import { describe, expect, it } from 'vitest';
import { party } from './engine';

async function start(value: string) {
  const p = party(['Ada', 'Bora', 'Can']);
  await p.ready;
  await p.send('Ada', 'duel_challenge', `Bora|${value}`);
  await p.send('Bora', 'duel_respond', 'accept');
  const turn = async (a: string, b: string) => {
    await p.send('Ada', 'duel_pick', a);
    await p.send('Bora', 'duel_pick', b);
  };
  return { p, turn, duel: () => p.views().pub.duels.at(-1)!, of: (id: string) => p.views().privates[id]!.duel };
}

describe('düello serisi', () => {
  it('seçilen tur sayısı kadar sürer, her turun kazananı puan alır, sonuç toplamdan çıkar', async () => {
    const { p, turn, duel, of } = await start('rps|3');
    expect(of('Ada')!.action!.title).toContain('1. tur');
    await turn('1:rock', '1:scissors');
    expect(duel()).toMatchObject({ status: 'picking', round: 2, wins: { Ada: 1 }, last: { round: 1, winnerId: 'Ada' } });
    expect(p.state.players.Ada!.breakdown.duel).toBe(10);
    await turn('2:rock', '2:paper');
    await turn('3:paper', '3:rock');
    expect(duel()).toMatchObject({ status: 'done', winnerId: 'Ada', wins: { Ada: 2, Bora: 1 } });
    expect([p.state.players.Ada!.breakdown.duel, p.state.players.Bora!.breakdown.duel]).toEqual([20, 10]);
    expect(of('Ada')!.info![0]).toContain('2 – 1');
    expect(of('Bora')!.info![0]).toContain('1 – 2');
    expect(p.state.penalties ?? []).toEqual([]); // seri tek maç sayılır
    expect(p.state.timeline.filter((e) => e.type === 'duel')).toHaveLength(1);
  });

  it('süren turun seçimi sızmaz, önceki turun geç dokunuşu sayılmaz', async () => {
    const { p, turn, duel } = await start('rps|3');
    await turn('1:rock', '1:rock');
    await p.send('Ada', 'duel_pick', '1:paper');
    expect(p.state.duels[0]!.picks).toEqual({});
    await p.send('Ada', 'duel_pick', '2:paper');
    expect(duel().picks).toBeUndefined();
    expect(JSON.stringify([p.views().pub, p.views().privates.Bora])).not.toMatch(/"Ada":"paper"/);
  });

  it('yarıda kalan seri oynanan turlarla biter, hiç oynanmayan düşer', async () => {
    const played = await start('rps|5');
    await played.turn('1:rock', '1:scissors');
    await played.p.advance(61000);
    expect(played.duel()).toMatchObject({ status: 'done', winnerId: 'Ada' });
    const idle = await start('rps|5');
    await idle.p.advance(61000);
    expect(idle.p.state.duels).toEqual([]);
    const left = await start('reflex|3');
    await left.turn('1:300', '1:250');
    await left.p.send('Bora', 'leave');
    expect(left.duel()).toMatchObject({ status: 'done', winnerId: 'Bora' });
  });

  it('geçersiz oyun ya da tur sayısı istek oluşturmaz', async () => {
    for (const bad of ['kart|1', 'rps|2', 'rps|99', 'constructor|1']) expect((await start(bad)).p.state.duels).toEqual([]);
  });
});

describe('refleks', () => {
  it.each([
    ['240', '310', 'Ada'],
    ['310', '240', 'Bora'],
    ['early', '900', 'Bora'],
    ['240', 'early', 'Ada'],
    ['40', '900', 'Bora'], // insan tepkisinden hızlı: erken
    ['early', 'early', null],
    ['240', '240', null],
  ])('%s ve %s', async (a, b, winner) => {
    const { turn, duel, of } = await start('reflex|1');
    expect(of('Ada')!.reflex).toMatchObject({ round: 1, wait: 1500 });
    await turn(`1:${a}`, `1:${b}`);
    expect(duel().winnerId).toBe(winner);
  });
  it('bozuk süre kabul edilmez', async () => {
    const { p } = await start('reflex|1');
    for (const v of ['1:', '1:-5', '1:1.5', '1:abc', '1:99999999', 'rock']) await p.send('Ada', 'duel_pick', v);
    expect(p.state.duels[0]!.picks).toEqual({});
  });
});

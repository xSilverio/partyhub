import { describe, expect, it } from 'vitest';
import { party } from './engine';

const names = ['Ada', 'Bora', 'Cem'];

async function started() {
  const p = party(names);
  await p.ready;
  await p.send('Ada', 'start_game', 'whowrote');
  for (const n of names) await p.send(n, 'act', `cevap-${n}`);
  return p;
}
const ownerOf = (p: Awaited<ReturnType<typeof started>>) => names.find((n) => p.views().pub.game!.title!.includes(`cevap-${n}`))!;

describe('Kim Yazdı?', () => {
  it('yazar gizli kalır, doğru tahmin puan alır', async () => {
    const p = await started();
    expect(p.views().pub.game!.phase).toBe('guess');
    const owner = ownerOf(p);
    expect(p.views().privates[owner]!.game!.action).toBeUndefined();
    const [a, b] = names.filter((n) => n !== owner) as [string, string];
    await p.send(a, 'act', owner);
    await p.send(b, 'act', a);
    expect(p.views().pub.game!.reveal!.title).toBe(`Yazan: ${owner}`);
    expect(p.state.players[a]!.score).toBe(10);
    expect(p.state.players[b]!.score).toBe(0);
    expect(p.state.players[owner]!.stats!.mystery).toBe(1);
  });

  it('bütün cevaplar bitince yeni soru gelir', async () => {
    const p = await started();
    for (let i = 0; i < 6; i++) await p.send('Ada', 'next');
    expect(p.views().pub.game!.phase).toBe('write');
    expect(p.state.game!.round).toBe(2);
  });

  it('yazar ayrılınca cevabı atlanır', async () => {
    const p = await started();
    const owner = ownerOf(p);
    await p.send(owner, 'leave');
    expect(p.views().pub.game!.phase).toBe('guess');
    expect(ownerOf(p)).not.toBe(owner);
  });

  it('gece ödülleri finalde görünür ve podyumdan önce gelir', async () => {
    const p = party(names);
    await p.ready;
    await p.send('Ada', 'start_game', 'nhie');
    await p.send('Ada', 'act', 'yes');
    await p.send('Bora', 'act', 'no');
    await p.send('Cem', 'act', 'no');
    await p.send('Ada', 'end_game');
    await p.send('Ada', 'final_start');
    expect(p.views().pub.final!.awards).toEqual([{ icon: '🙊', title: 'Açık Kitap', names: ['Ada'], detail: '1 itiraf' }]);
  });
});

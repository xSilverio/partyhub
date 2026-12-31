import { describe, expect, it } from 'vitest';
import { stepKey } from '../src/engine/views';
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

describe('GM: soruyu oyuncular sorsun', () => {
  const open = async (game: string, names = ['a', 'b', 'c']) => {
    const p = party(names);
    await p.ready;
    await p.send('a', 'start_game', game); // rng 0: soru havuzdan
    const g = () => p.views().pub.game!;
    const ask = (id = 'a', key = stepKey(g())) => p.send(id, 'players_ask', key);
    const all = async (value: (id: string) => string) => { for (const n of names) await p.send(n, 'act', value(n)); };
    return { p, g, ask, all, score: (id: string) => p.state.players[id]!.score };
  };

  it('yalnızca GM; geç kalan ya da ikinci basış bir şey değiştirmez; soru sormayan oyunda tuş yok', async () => {
    const { p, g, ask } = await open('nhie');
    const before = g().prompt;
    await ask('b');
    await ask('a', 'nhie:9:answer');
    expect([g().ask, g().prompt]).toEqual(['open', before]);
    await ask();
    expect([g().ask, g().phase, g().round]).toEqual(['asking', 'score', 1]);
    await p.send('a', 'act', '2');
    await p.send('b', 'act', 'yes');
    await ask();
    expect([g().ask, g().phase, g().answered]).toEqual(['asking', 'answer', ['b']]);
    for (const game of ['vampire', 'taboo', 'charades', 'twotruths', 'lookalike', 'estate']) expect((await open(game)).g().ask, game).toBeUndefined();
  });

  it('Ben Hiç: verilmiş cevaplar silinir; sonuç ekranında sıradaki soru olur ve cezalar kalkar', async () => {
    const { p, g, ask, all, score } = await open('nhie');
    await p.send('b', 'act', 'yes');
    await ask();
    await p.send('a', 'act', '1.6');
    expect(g().answered).toEqual([]);
    await all((n) => (n === 'a' ? 'yes' : 'no'));
    expect([score('a'), score('b')]).toEqual([16, 0]);
    p.state.penalties = [{ id: 'b', name: 'b', text: 'x', best: false }];
    await ask();
    expect([g().phase, g().round, p.views().pub.penalties]).toEqual(['score', 2, []]);
    await p.advance(60_000); // çarpan girilene kadar beklenir
    expect(g().phase).toBe('score');
  });

  it('En Çok Kim: çarpan GM\'den gelir; atlanırsa havuzdan soru', async () => {
    const { p, g, ask, all, score } = await open('most_likely');
    await ask();
    expect([g().phase, g().x, p.views().privates.b!.game!.action]).toEqual(['score', undefined, undefined]);
    await p.send('b', 'act', '2');
    await p.send('a', 'act', '2');
    await all(() => 'b');
    expect([g().phase, score('a')]).toEqual(['reveal', 20]);
    await ask();
    await p.send('a', 'next', stepKey(g()));
    expect([g().phase, g().round, g().ask]).toEqual(['vote', 2, 'open']);
  });

  it('Doğruluk/Cesaret: tür seçilmeden sıraya alınır, geri alınabilir; açık görevin yerine geçer', async () => {
    const { p, g, ask } = await open('truth_or_dare');
    await ask();
    expect(g().ask).toBe('queued');
    await ask();
    expect(g().ask).toBe('open');
    await p.send('a', 'act', 'dare');
    expect(g()).toMatchObject({ phase: 'perform', ask: 'open' });
    await ask();
    expect(g()).toMatchObject({ phase: 'score', kind: 'dare', prompt: expect.stringContaining('görevi oyuncular') });
    await p.send('a', 'act', '2');
    await p.send('a', 'act', 'done');
    await ask();
    expect(g()).toMatchObject({ phase: 'choose', activeId: 'b', round: 2, ask: 'queued' });
    await p.send('b', 'act', 'truth');
    expect(g()).toMatchObject({ phase: 'score', prompt: expect.stringContaining('soruyu oyuncular') });
    await p.send('a', 'act', '1');
    await p.send('b', 'act', 'done');
    await p.send('a', 'next');
    expect(g()).toMatchObject({ phase: 'choose', activeId: 'c', ask: 'open' });
  });

  it('Kim Yazdı: tahminler sürerken sıraya alınır, son cevaptan sonra gelir', async () => {
    const { p, g, ask, all, score } = await open('whowrote');
    await all((n) => `cevap ${n}`);
    await ask();
    expect(g()).toMatchObject({ phase: 'guess', ask: 'queued' });
    for (let i = 0; i < 6; i++) await p.send('a', 'next');
    expect(g()).toMatchObject({ phase: 'score', round: 2, ask: 'asking' });
    await p.send('a', 'act', '2');
    expect(g()).toMatchObject({ phase: 'write', x: 2, answered: [] });
    await all((n) => `yeni ${n}`);
    const owner = g().focus!.slice(-1);
    const [x] = ['a', 'b', 'c'].filter((n) => n !== owner);
    await p.send(x!, 'act', owner);
    await p.send('a', 'next');
    expect(score(x!)).toBe(20);
    for (let i = 0; i < 4; i++) await p.send('a', 'next');
    await p.send('a', 'next');
    expect(g()).toMatchObject({ phase: 'write', round: 3, ask: 'open' });
    expect(g().x).not.toBe(2);
  });

  it('Aynı Dalga: kategori oyunculardan, puan girilen çarpanla', async () => {
    const { p, g, ask, all, score } = await open('wavelength');
    await ask();
    expect(g()).toMatchObject({ phase: 'score', focus: expect.stringContaining('kategoriyi oyuncular') });
    await p.send('a', 'act', '2');
    await all(() => 'elma');
    await ask(); // eşleşmeler kontrol edilirken sıraya alınır
    expect(g()).toMatchObject({ phase: 'check', ask: 'queued' });
    await p.send('a', 'act', 'ok');
    expect(score('b')).toBe(20);
    await p.send('a', 'next');
    expect(g()).toMatchObject({ phase: 'score', round: 2 });
    await p.send('a', 'next');
    expect(g()).toMatchObject({ phase: 'write', round: 2, ask: 'open' });
  });

  it('Beni Tanıyor musun: şıklar A–D olur; son sorudan sonra tuş yok', async () => {
    const { p, g, ask, all, score } = await open('know', ['a', 'b']);
    await p.send('b', 'act', p.views().privates.b!.game!.action!.options![0]!.value);
    await ask();
    expect(g()).toMatchObject({ phase: 'ask', ask: 'asking', answered: [], prompt: expect.stringContaining('oyuncular soruyor') });
    await all(() => 'C');
    expect([g().reveal!.title, score('b')]).toEqual(['a: “C”', 10]);
    await ask();
    expect(g()).toMatchObject({ phase: 'ask', round: 2, ask: 'asking', subjectId: 'b' });
    while (g().round < 6) await p.send('a', 'next');
    await p.send('a', 'next');
    expect(g()).toMatchObject({ phase: 'reveal', round: 6 });
    expect(g().ask).toBeUndefined();
  });
});

import { describe, expect, it } from 'vitest';
import { groupAnswers, sameAnswer } from '../src/engine/games/match';
import { BASE_LIBRARY, parseLibrary, serializeLibrary } from '../src/questions/library';
import { party } from './engine';

const NAMES = ['Ada', 'Bora', 'Cem', 'Duru'];
async function start(game: string) {
  const p = party(NAMES);
  await p.ready;
  await p.send('Ada', 'start_game', game);
  return p;
}
const priv = (p: Awaited<ReturnType<typeof start>>, id: string) => p.views().privates[id]!.game!;
const pub = (p: Awaited<ReturnType<typeof start>>) => p.views().pub.game!;

describe('yazım hatası eşleştirme', () => {
  it('küçük hataları aynı sayar, farklı sözcükleri saymaz', () => {
    for (const [a, b] of [['Pizza', 'piza'], ['çilek', 'CİLEK'], ['dondurma', 'dondrma'], ['kalem', 'kalemler'], ['buz dolabı', 'buzdolabi'], ['televizyon', 'televziyon']])
      expect(sameAnswer(a!, b!), `${a} ${b}`).toBe(true);
    for (const [a, b] of [['kedi', 'keçi'], ['elma', 'alma'], ['2024', '2025'], ['masa', 'kasa'], ['armut', 'karpuz']])
      expect(sameAnswer(a!, b!), `${a} ${b}`).toBe(false);
    expect(groupAnswers([['1', 'elma'], ['2', 'armut'], ['3', 'Elma!']])).toEqual([['1', '3'], ['2']]);
  });
});

describe('listeler', () => {
  it('dışa aktarımda korunur', () => {
    const back = parseLibrary(serializeLibrary(BASE_LIBRARY));
    for (const k of ['taboo', 'charades', 'wave'] as const) expect(back[k]).toEqual(BASE_LIBRARY[k]);
  });
});

describe('Tabu', () => {
  it('kartı yalnızca anlatan ve rakip görür; bilinen kelime takıma puan yazar', async () => {
    const p = await start('taboo');
    const describer = pub(p).activeId!;
    await p.send(describer, 'act', 'start');
    const seeing = NAMES.filter((n) => priv(p, n).info?.[0]?.startsWith('🎯'));
    expect(seeing).toHaveLength(3);
    const mate = NAMES.find((n) => !seeing.includes(n))!;
    const ok = priv(p, describer).action!.options.find((o) => o.value.startsWith('ok'))!.value;
    await p.send(mate, 'act', ok);
    await p.send(describer, 'act', ok);
    await p.send(describer, 'act', ok); // eski karta ikinci basış sayılmaz
    expect(p.state.players[describer]!.score).toBe(5);
    expect(p.state.players[mate]!.score).toBe(5);
    await p.advance(61000);
    expect(pub(p).phase).toBe('result');
  });
});

describe('Aynı Dalga', () => {
  it('GM eşleşmeleri birleştirir, sonra puan verilir', async () => {
    const p = await start('wavelength');
    const team = (n: string) => priv(p, n).info![0]!;
    const mates = NAMES.filter((n) => team(n) === team('Ada'));
    for (const n of NAMES) await p.send(n, 'act', mates.includes(n) ? (n === mates[0] ? 'araba' : 'otomobil') : 'uçak');
    expect(pub(p).phase).toBe('check');
    const cars = priv(p, 'Ada').action!.options.filter((o) => /araba|otomobil/.test(o.label));
    for (const c of cars) await p.send('Ada', 'act', c.value);
    await p.send('Ada', 'act', 'ok');
    expect(pub(p).phase).toBe('reveal');
    for (const n of NAMES) expect(p.state.players[n]!.score).toBe(10);
  });
});

describe('Sessiz Sinema', () => {
  it('tek film listesi vardır; eski seviyeli liste yok sayılır', () => {
    expect(new Set(Object.values(BASE_LIBRARY.charades).map((l) => l.join())).size).toBe(1);
    const old = parseLibrary(JSON.stringify({ charades: { soft: ['Uyumak'] } }));
    expect(old.charades).toEqual(BASE_LIBRARY.charades);
  });

  it('ilk bilen kazanır, anlatan yarım puan alır', async () => {
    const p = await start('charades');
    expect(priv(p, 'Bora').info![0]).not.toContain('🎬');
    await p.send('Ada', 'act', 'start');
    await p.send('Bora', 'act', 'Cem');
    await p.send('Ada', 'act', 'Cem');
    await p.send('Ada', 'act', 'Bora');
    expect(p.state.players.Cem!.score).toBe(20);
    expect(p.state.players.Ada!.score).toBe(10);
    expect(p.state.players.Bora!.score).toBe(0);
    await p.send('Ada', 'next');
    expect(pub(p).activeId).toBe('Bora');
  });
});

import { describe, expect, it } from 'vitest';
import { JAIL, LUCK_CARDS, MONEY, rentOf, TILES } from '../src/estate';
import { party } from './engine';

/** Daha uzun deneme: TOHUM=80 npx vitest run tests/estate.test.ts */
const SEEDS = Number(process.env.TOHUM ?? 6);
const NAMES = ['Ada', 'Bora', 'Can'];
/** Her zar bu değeri verir (1-6). */
const face = (n: number) => (n - 0.5) / 6;

async function play(names = NAMES) {
  const p = party(names);
  await p.ready;
  await p.send(names[0]!, 'start_game', 'estate');
  const data = () => p.state.game!.data;
  const g = () => p.views().pub.game!;
  const seat = (id: string) => data().seats[id];
  /** Sıradakini `at` karesinin `steps` öncesine koyar, zar attırır, yürüyüşü bitirir. */
  const goTo = async (at: number) => {
    const id = data().turn as string;
    seat(id).at = (at - 2 + TILES.length) % TILES.length;
    p.roll = face(1);
    await p.send(id, 'act', 'roll');
    data().again = false;
    await p.advance(60000);
    return id;
  };
  return { p, data, g, seat, goTo };
}
const tileOf = (name: string) => TILES.findIndex((t) => t.name === name);

describe('Monopoly', () => {
  it('tahta: 28 kare, köşeler yerinde, sokaklar üçer yer', () => {
    expect(TILES).toHaveLength(28);
    expect([0, 9, 14, 23].map((i) => TILES[i]!.kind)).toEqual(['start', 'jail', 'park', 'police']);
    for (const s of [0, 1, 2, 3, 4]) expect(TILES.filter((t) => t.street === s)).toHaveLength(3);
    expect(TILES.filter((t) => t.kind === 'penalty')).toHaveLength(5);
  });

  it('zarı yalnızca sırası gelen atar; yürür, satın alır, kira toplar', async () => {
    const { p, data, g, seat, goTo } = await play();
    await p.send('Bora', 'act', 'roll');
    expect(g().phase).toBe('roll');
    const at = tileOf('Kuaför');
    await goTo(at);
    expect(g()).toMatchObject({ phase: 'buy', activeId: 'Ada', estate: { offer: { tile: at, cost: 120 } } });
    await p.send('Bora', 'act', 'buy');
    expect(data().lots).toEqual({});
    await p.send('Ada', 'act', 'buy');
    expect(seat('Ada').cash).toBe(MONEY.start - 120);
    await p.advance(5000);
    expect(g().activeId).toBe('Bora');
    await goTo(at);
    const rent = rentOf(at, 0, false);
    expect(seat('Bora').cash).toBe(MONEY.start - rent);
    expect(seat('Ada').cash).toBe(MONEY.start - 120 + rent);
  });

  it('kendi yerine kat çıkar; sokağın tamamı kirayı ikiye katlar', async () => {
    const { p, data, seat, goTo } = await play();
    const at = tileOf('Kuaför');
    for (const i of [1, 2, 4]) data().lots[i] = { owner: 'Ada', level: 0 };
    await goTo(at);
    await p.send('Ada', 'act', 'buy');
    expect(data().lots[at].level).toBe(1);
    await p.advance(5000);
    await goTo(at);
    expect(seat('Bora').cash).toBe(MONEY.start - rentOf(at, 1, true));
    expect(rentOf(at, 1, true)).toBe(2 * rentOf(at, 1, false));
  });

  it('başlangıçtan geçince para gelir', async () => {
    const { seat, goTo } = await play();
    await goTo(1);
    expect(seat('Ada')).toMatchObject({ at: 1, cash: MONEY.start + MONEY.lap });
  });

  it('ceza karesi Doğruluk/Cesaret havuzundan ceza zorluğuyla soru çeker; yapan puan alır, pas geçen öder', async () => {
    const { p, data, g, seat, goTo } = await play();
    await goTo(3);
    // aynı rng 0.5'in altında: Doğruluk
    expect(g()).toMatchObject({ phase: 'card', kind: 'truth', prompt: expect.stringContaining('truth_or_dare:truth') });
    expect(p.drawn).toEqual([['soft']]);
    expect(g().deadline).toBeUndefined();
    expect(p.views().privates.Bora!.game!.action).toBeUndefined();
    await p.send('Ada', 'act', 'done');
    expect(p.state.players.Ada!.score).toBe(10);
    await p.advance(5000);
    p.roll = 0;
    // Kartın zorluğunu GM'in ceza zorluğu belirler, oyununki değil.
    await p.send('Ada', 'toggle_difficulty', 'extreme');
    await p.send('Ada', 'toggle_penalty_level', 'medium');
    await goTo(3);
    expect(p.drawn.at(-1)).toEqual(['soft', 'medium']);
    await p.send('Bora', 'act', 'pass');
    expect(seat('Bora').cash).toBe(MONEY.start - MONEY.skip);
    expect(data().pot).toBe(MONEY.skip);
    expect(p.state.players.Bora!.score).toBe(0);
  });

  it('Cesaret kartı eş isterse kurayla seçer; istemeyen çekilir', async () => {
    const { p, data, g } = await play();
    p.partnerDares = true;
    Object.assign(data(), { phase: 'roll' });
    data().seats.Ada.jail = 3;
    p.roll = 0.6;
    await p.send('Ada', 'act', 'card');
    expect(g().kind).toBe('dare');
    const [first] = g().crew!;
    await p.send(first!, 'act', 'decline');
    const [second] = g().crew!;
    expect(second).not.toBe(first);
    await p.send(second!, 'act', 'decline');
    expect(g().crew).toBeUndefined();
    await p.send('Ada', 'act', 'done');
    expect(data().seats.Ada.jail).toBeUndefined();
    await p.advance(5000);
    expect(g()).toMatchObject({ phase: 'roll', activeId: 'Ada' });
  });

  it('borcunu ödeyemeyen elenmez: ceza kartı çeker, pas geçerse en ucuz yerini kaybeder', async () => {
    const { p, data, g, seat, goTo } = await play();
    const at = tileOf('Gökdelen');
    data().lots = { [at]: { owner: 'Bora', level: 3 }, 1: { owner: 'Ada', level: 0 }, 5: { owner: 'Ada', level: 0 } };
    seat('Ada').cash = 50;
    await goTo(at);
    expect(seat('Ada').cash).toBe(0);
    expect(seat('Bora').cash).toBe(MONEY.start + 50);
    await p.advance(5000);
    expect(g()).toMatchObject({ phase: 'card', estate: { why: 'debt' } });
    await p.send('Ada', 'act', 'pass');
    expect(Object.keys(data().lots).map(Number)).toEqual([5, at]);
    await p.advance(5000);
    expect(g()).toMatchObject({ phase: 'roll', activeId: 'Bora' });
  });

  it('kodes: polis yakalar, kefaletle çıkılır; üç çift de kodese götürür', async () => {
    const { p, data, g, seat, goTo } = await play();
    await goTo(23);
    expect(seat('Ada')).toMatchObject({ at: JAIL, jail: 3 });
    Object.assign(data(), { turn: 'Ada', joined: p.state.players.Ada!.joinedAt, phase: 'roll' });
    await p.send('Ada', 'act', 'bail');
    expect(seat('Ada')).toMatchObject({ cash: MONEY.start - MONEY.bail });
    expect(seat('Ada').jail).toBeUndefined();
    expect(g().phase).toBe('move');
    Object.assign(data(), { phase: 'roll', doubles: 2 });
    await p.send('Ada', 'act', 'roll');
    expect(seat('Ada').jail).toBe(3);
    expect(g().estate!.move).toMatchObject({ steps: 0, dice: [expect.any(Number), expect.any(Number)] });
  });

  it('şans kartlarının hiçbiri oyunu kilitlemez, parayı eksiye düşürmez', async () => {
    for (let i = 0; i < LUCK_CARDS.length; i++) {
      const { p, data, g, seat, goTo } = await play();
      seat('Ada').cash = 10;
      data().lots[1] = { owner: 'Ada', level: 0 };
      seat('Ada').at = 4;
      p.roll = face(1);
      await p.send('Ada', 'act', 'roll');
      data().again = false;
      p.roll = (i + 0.5) / LUCK_CARDS.length;
      await p.advance(4000);
      expect(g().estate!.luck, LUCK_CARDS[i]!.text).toBe(LUCK_CARDS[i]!.text);
      for (let n = 0; n < 8 && g().activeId === 'Ada'; n++) {
        if (g().phase === 'card') await p.send('Ada', 'act', 'pass');
        await p.advance(30000);
      }
      expect(g().activeId, LUCK_CARDS[i]!.text).not.toBe('Ada');
      for (const s of g().estate!.seats) expect(s.cash).toBeGreaterThanOrEqual(0);
      void goTo;
    }
  });

  it('kimse dokunmasa da ilerler ve biter; ilk üç puan alır', async () => {
    const { p, g } = await play(['a', 'b', 'c', 'd', 'e', 'f']);
    let seed = 7;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 3000 && g().phase !== 'end'; i++) {
      p.roll = next();
      const { phase, activeId } = g();
      if (phase === 'card') await p.send(activeId!, 'act', i % 2 ? 'done' : 'pass');
      else if (phase === 'buy') await p.send(activeId!, 'act', 'buy');
      else await p.advance(30000);
      for (const s of g().estate!.seats) expect(s.cash).toBeGreaterThanOrEqual(0);
    }
    expect(g()).toMatchObject({ phase: 'end', estate: { lap: 10, laps: 10 } });
    const top = [...g().estate!.seats].sort((a, b) => b.worth - a.worth)[0]!;
    expect(p.state.players[top.id]!.score).toBeGreaterThanOrEqual(30);
    await p.send('a', 'next');
    expect(p.state.game).toBeNull();
    expect(p.state.summary!.game).toBe('estate');
  });

  it('rastgele oynanan partide giren, çıkan, durduran olsa da kilitlenmez; para eksiye düşmez', async () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const names = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].slice(0, 2 + (seed % 6));
      const { p } = await play(names);
      let s = seed * 7919;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      let same = 0, last = '';
      p.partnerDares = seed % 2 === 0;
      for (let i = 0; i < 8000 && p.state.game && p.state.game.data.phase !== 'end'; i++) {
        p.roll = rnd();
        const { pub, privates } = p.views();
        const who = Object.keys(privates)[Math.floor(rnd() * Object.keys(privates).length)]!;
        const options = privates[who]?.game?.action?.options ?? [];
        const k = rnd();
        if (k < 0.004 && pub.players.length > 2) await p.send(who, 'leave');
        else if (k < 0.008) await p.send(`yeni${i}`, 'join', `yeni${i}`);
        else if (k < 0.03) { await p.send('a', 'toggle_pause'); await p.advance(40000); await p.send('a', 'toggle_pause'); }
        else if (k < 0.05) await p.send('a', 'next');
        else if (options.length) await p.send(who, 'act', options[Math.floor(rnd() * options.length)]!.value);
        else await p.advance(1500);
        const e = p.views().pub.game?.estate;
        for (const x of e?.seats ?? []) expect(x.cash).toBeGreaterThanOrEqual(0);
        for (const l of Object.values(e?.lots ?? {})) expect(e!.seats.some((x) => x.id === l.owner)).toBe(true);
        const key = JSON.stringify([p.state.game?.round, p.state.game?.data.phase, e?.seats.length]);
        same = key === last ? same + 1 : 0;
        last = key;
        expect(same, `tohum ${seed}: ${key}`).toBeLessThan(300);
      }
      expect(p.state.game?.data.phase, `tohum ${seed}`).toBe('end');
    }
  }, 60000);

  it('ayrılanın yerleri boşa çıkar, sıra geçer; sonradan gelen masaya oturur', async () => {
    const { p, data, g } = await play();
    data().lots[1] = { owner: 'Ada', level: 2 };
    await p.send('Ada', 'leave');
    expect(data().lots).toEqual({});
    expect(g().activeId).toBe('Bora');
    await p.send('Ece', 'join', 'Ece');
    await p.advance(100);
    expect(g().estate!.seats.map((s) => s.id)).toEqual(['Bora', 'Can', 'Ece']);
    expect(new Set(g().estate!.seats.map((s) => s.color)).size).toBe(3);
  });

  it('GM geçer; süre durunca bekler; erken bitirince bir el dolduysa sıralama puanı verilir', async () => {
    const { p, data, g } = await play();
    await p.send('Bora', 'next');
    expect(g().activeId).toBe('Ada');
    await p.send('Ada', 'next');
    expect(g().activeId).toBe('Bora');
    await p.send('Ada', 'toggle_pause');
    await p.advance(90000);
    await p.advance(90000);
    expect(g()).toMatchObject({ phase: 'roll', activeId: 'Bora', paused: true });
    await p.send('Ada', 'toggle_pause');
    data().lap = 2;
    data().seats.Can.cash = 5000;
    await p.send('Ada', 'end_game');
    expect(p.state.summary!.rows[0]).toMatchObject({ id: 'Can', points: 30 });
  });
});

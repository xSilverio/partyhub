import { describe, expect, it } from 'vitest';
import POOL from '../data/penalties.json';
import { penalizeExtremes } from '../src/engine/penalty';
import type { Ctx } from '../src/engine/state';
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

describe('ceza havuzu', () => {
  it('her zorlukta 100 ceza var; aynısı iki kez geçmez', () => {
    expect([POOL.soft, POOL.medium, POOL.bold, [...POOL.extreme, ...POOL.spicy]].map((l) => l.length)).toEqual([100, 100, 100, 100]);
    const all = Object.values(POOL).flat();
    expect(new Set(all).size).toBe(all.length);
    for (const t of all) expect(t, t).toMatch(/^["\p{Lu}].{15,110}[.?!]$/u);
  });

  /** `times` aralıkta çıkan görevler, simgesiz. */
  const draws = async (times: number, setup: (p: ReturnType<typeof party>) => Promise<void>) => {
    const p = party(names);
    await p.ready;
    await p.send('Ada', 'set_penalty', 'confess');
    await setup(p);
    const ctx = { state: p.state, now: 0, rng: Math.random } as Ctx;
    return Array.from({ length: times }, () => (penalizeExtremes(ctx, { Ada: 1, Bora: 0 }), p.state.penalties!)).flat().map((x) => x.text.replace('🎭 ', ''));
  };

  it('seçili seviyeden gelir, havuz tükenmeden tekrar etmez', async () => {
    const soft = await draws(50, async () => {});
    expect(new Set(soft)).toEqual(new Set(POOL.soft));
    expect(await draws(60, async () => {})).toHaveLength(120); // tükenince baştan
    const bold = await draws(20, async (p) => { await p.send('Ada', 'toggle_penalty_level', 'bold'); await p.send('Ada', 'toggle_penalty_level', 'soft'); });
    expect(bold.every((t) => POOL.bold.includes(t))).toBe(true);
  });

  it('ekstremdeki cinsel görevler kapatılabilir', async () => {
    const extreme = async (p: ReturnType<typeof party>) => { await p.send('Ada', 'toggle_penalty_level', 'extreme'); await p.send('Ada', 'toggle_penalty_level', 'soft'); };
    expect((await draws(50, extreme)).filter((t) => POOL.spicy.includes(t))).toHaveLength(50);
    expect((await draws(80, async (p) => { await extreme(p); await p.send('Ada', 'toggle_penalty_spicy'); })).filter((t) => POOL.spicy.includes(t))).toEqual([]);
  });

  it('zorluğu yalnızca GM değiştirir; oyunun zorluğuna karışmaz, sonraki oyunda da sürer', async () => {
    const p = party(names);
    await p.ready;
    await p.send('Bora', 'toggle_penalty_level', 'bold');
    await p.send('Bora', 'toggle_penalty_spicy');
    await p.send('Ada', 'toggle_penalty_level', 'soft'); // sonuncusu kapanmaz
    expect(p.views().pub).toMatchObject({ penaltyLevels: ['soft'], penaltySpicy: true });
    await p.send('Ada', 'start_game', 'nhie');
    await p.send('Ada', 'toggle_penalty_level', 'medium');
    await p.send('Ada', 'toggle_difficulty', 'bold');
    expect(p.views().pub).toMatchObject({ penaltyLevels: ['soft', 'medium'], difficulties: ['soft', 'bold'] });
    await p.send('Ada', 'end_game');
    await p.send('Ada', 'start_game', 'nhie');
    expect(p.views().pub).toMatchObject({ penaltyLevels: ['soft', 'medium'], difficulties: ['soft'] });
  });
});

describe('cezalar', () => {
  it('aralık dolunca en iyiye ve en kötüye verilir, sonraki soruda silinir', async () => {
    expect((await nhie('shot', 4)).views().pub.penalties).toEqual([]);
    const p = await nhie('shot');
    expect(p.views().pub.penalties).toMatchObject([{ name: 'Ada', best: true }, { name: 'Cem', best: false }]);
    await p.send('Ada', 'next');
    expect(p.views().pub.penalties).toEqual([]);
  });

  it('görev çıkınca oyun yapılacak kadar bekler, shot beklemez', async () => {
    for (const [mode, shown] of [['confess', 2], ['shot', 0]] as const) {
      const p = await nhie(mode);
      await p.advance(20_000);
      expect(p.views().pub.penalties).toHaveLength(shown);
      await p.advance(25_000);
      expect(p.views().pub.penalties).toEqual([]);
    }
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

import { describe, expect, it } from 'vitest';
import { OPTIONS, encodeAvatar, lookOf, randomAvatar } from '../src/avatar';
import { PERKS } from '../src/perks';
import { party } from './engine';

const CODE = encodeAvatar(OPTIONS.map(() => 0));

async function lobby() {
  const p = party(['Ada', 'Bora', 'Cem']);
  await p.ready;
  for (const n of ['Ada', 'Bora', 'Cem']) await p.send(n, 'set_avatar', CODE);
  return p;
}

describe('karakter ve avantaj', () => {
  it('yalnızca geçerli kodlar kabul edilir', async () => {
    const p = await lobby();
    await p.send('Ada', 'set_avatar', '99.0.0');
    expect(p.state.players.Ada!.avatar).toBe(CODE);
    for (let i = 0; i < 50; i++) expect(lookOf(encodeAvatar(randomAvatar()))).not.toBeNull();
    expect(p.views().pub.players[0]!.avatar).toBe(CODE);
  });

  it('on avantaj var; ilk oyundan sonra değiştirilemez, geç gelen bir kez seçer', async () => {
    expect(Object.keys(PERKS)).toHaveLength(10);
    const p = await lobby();
    await p.send('Ada', 'set_perk', 'brave');
    await p.send('Ada', 'set_perk', 'open');
    expect(p.state.players.Ada!.perk).toBe('open');
    await p.send('Ada', 'start_game', 'nhie');
    await p.send('Ada', 'set_perk', 'brave');
    await p.send('Bora', 'set_perk', 'brave');
    await p.send('Bora', 'set_perk', 'open');
    expect([p.state.players.Ada!.perk, p.state.players.Bora!.perk]).toEqual(['open', 'brave']);
  });

  it('avantaj yalnızca sahibine ek puan verir', async () => {
    const p = await lobby();
    await p.send('Ada', 'set_perk', 'open');
    await p.send('Ada', 'start_game', 'nhie');
    for (const n of ['Ada', 'Bora', 'Cem']) await p.send(n, 'act', 'yes');
    const { Ada, Bora } = p.state.players as Record<string, { score: number; breakdown: { nhie?: number } }>;
    expect(Bora!.score).toBe(10);
    expect(Ada!.score).toBe(12);
    expect(Ada!.breakdown.nhie).toBe(12);
    expect(p.state.game!.gained.Ada).toBe(12);
  });
});

describe('Kim Kendine Benziyor?', () => {
  it('kendine oy verilemez; en çok oyu alan puan kazanır', async () => {
    const p = await lobby();
    await p.send('Ada', 'start_game', 'lookalike');
    await p.send('Ada', 'act', 'Ada');
    expect(p.views().privates.Ada!.game!.action!.selected).toBeUndefined();
    expect(p.views().privates.Ada!.game!.action!.options.map((o) => o.value)).toEqual(['Bora', 'Cem']);
    await p.send('Ada', 'act', 'Bora');
    await p.send('Cem', 'act', 'Bora');
    await p.send('Bora', 'act', 'Cem');
    expect(p.views().pub.game!.phase).toBe('reveal');
    expect(p.state.players.Bora!.score).toBe(10);
    expect(p.state.players.Cem!.score).toBe(0);
    await p.send('Ada', 'next');
    expect(p.state.game).toBeNull();
    expect(p.state.summary!.game).toBe('lookalike');
  });
});

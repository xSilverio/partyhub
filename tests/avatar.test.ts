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

describe('karakter kodu', () => {
  it('dokuz seçenekli eski kodlar aynı kişiye çevrilir', () => {
    const old = lookOf('2.4.6.3.2.3.3.5.4')!;
    expect(old.hairColor).toBe('#d4582c');
    expect(old.eyeColor).toBe('#2f8a50');
    expect(old.hair.kind).toBe('buzz');
    expect([old.outfit, old.shirt, old.beard]).toEqual(['overalls', '#3f9a58', 'stubble']);
    // Eski sürümün her geçerli değeri çevrilir, sınır dışı değer reddedilir.
    [6, 8, 10, 11, 6, 6, 11, 7, 6].forEach((n, row) => {
      for (let v = 0; v <= n; v++) expect(!!lookOf(Array.from({ length: 9 }, (_, i) => (i === row ? v : 0)).join('.'))).toBe(v < n);
    });
  });

  it('kısa ama yeni kodlarda eksik seçenek ilk değeri alır; kod komut sınırına sığar', () => {
    expect(lookOf(Array(32).fill(1).join('.'))).not.toBeNull();
    expect(lookOf(Array(OPTIONS.length + 1).fill(0).join('.'))).toBeNull();
    expect(encodeAvatar(OPTIONS.map((o) => o.values.length - 1)).length).toBeLessThan(180);
  });
});

describe('Tıpkısının Aynısı', () => {
  const play = async (names: string[]) => {
    const p = party(names);
    await p.ready;
    await p.send(names[0]!, 'start_game', 'lookalike');
    return p;
  };
  const ready = async (p: Awaited<ReturnType<typeof play>>, names: string[]) => {
    for (const n of names) await p.send(n, 'act', CODE);
  };
  const game = (p: Awaited<ReturnType<typeof play>>) => p.views().pub.game!;

  it('üç kişide tek oylama: kendine oy verilemez, en çok oyu alan kazanır', async () => {
    const all = ['Ada', 'Bora', 'Cem'], p = await play(all);
    expect(game(p).phase).toBe('create');
    await ready(p, ['Ada', 'Bora']);
    expect(game(p).answered).toEqual(['Ada', 'Bora']);
    await p.send('Ada', 'act', 'edit');
    expect(game(p).answered).toEqual(['Bora']);
    await ready(p, ['Ada', 'Cem']);
    expect(game(p).phase).toBe('vote');
    await p.send('Ada', 'act', 'Ada');
    expect(p.views().privates.Ada!.game!.action!.selected).toBeUndefined();
    expect(p.views().privates.Ada!.game!.action!.options.map((o) => o.value)).toEqual(['Bora', 'Cem']);
    await p.send('Ada', 'act', 'Bora');
    await p.send('Cem', 'act', 'Bora');
    await p.send('Bora', 'act', 'Cem');
    expect(game(p).phase).toBe('reveal');
    expect([p.state.players.Bora!.score, p.state.players.Cem!.score]).toEqual([10, 0]);
    await p.send('Ada', 'next');
    expect(p.state.game).toBeNull();
    expect(p.state.summary!.game).toBe('lookalike');
  });

  it('beş kişide eleme, iki yarı final ve final; kapışanlar oy vermez, oylar sonuçtan önce görünmez', async () => {
    const all = ['A', 'B', 'C', 'D', 'E'], p = await play(all);
    await ready(p, all);
    expect(game(p).steps!.names).toEqual(['Benzet', 'Eleme', '1. yarı final', '2. yarı final', 'Final']);
    for (const [by, to] of [['A', 'B'], ['B', 'A'], ['C', 'A'], ['D', 'B'], ['E', 'A']] as const) {
      expect(game(p).reveal).toBeUndefined();
      await p.send(by, 'act', to);
    }
    // A 3, B 2 oy; C ve D kurayla geçer.
    expect(game(p).reveal!.lines.map((l) => l.label)).toEqual(['A · 3 oy', 'B · 2 oy', 'C · 0 oy', 'D · 0 oy', 'Elenenler']);
    expect(p.state.players.E!.score).toBe(0);
    await p.send('A', 'next');
    expect(game(p).rivals).toEqual(['A', 'D']);
    await p.send('A', 'act', 'D');
    expect(game(p).answered).toEqual([]);
    for (const n of ['B', 'C', 'E']) await p.send(n, 'act', 'D');
    expect(game(p).reveal!.lines.find((l) => l.win)!.label).toBe('D · 3 oy');
    await p.send('A', 'next');
    expect(game(p).rivals).toEqual(['B', 'C']);
    for (const n of ['A', 'D', 'E']) await p.send(n, 'act', 'B');
    await p.send('A', 'next');
    expect(game(p).rivals).toEqual(['D', 'B']);
    await p.send('A', 'act', 'D');
    await p.send('C', 'act', 'D');
    await p.send('E', 'act', 'B');
    expect(p.state.players.D!.score).toBe(5 + 10 + 20);
    expect(p.state.players.B!.score).toBe(5 + 10);
    await p.send('A', 'next');
    expect(p.state.game).toBeNull();
  });

  it('süre bitince eldeki karakterlerle başlar; GM süreyi kısa bir payla keser', async () => {
    const all = ['A', 'B', 'C', 'D'], p = await play(all);
    await p.send('B', 'next');
    await ready(p, ['A', 'B', 'C']);
    await p.send('A', 'next');
    expect(game(p).phase).toBe('create');
    await p.advance(4000);
    expect(game(p).phase).toBe('vote');
    expect(game(p).rivals).toEqual(['A', 'B', 'C']);
    expect(p.views().privates.D!.game!.action!.options).toHaveLength(3);
  });

  it('dört kişide yarışan ayrılırsa rakibi kazanır', async () => {
    const all = ['A', 'B', 'C', 'D'], p = await play(all);
    await ready(p, all);
    for (const [by, to] of [['A', 'B'], ['B', 'C'], ['C', 'B'], ['D', 'C']] as const) await p.send(by, 'act', to);
    await p.send('A', 'next');
    expect(game(p).rivals).toEqual(['B', 'C']);
    await p.send('B', 'leave');
    expect(game(p).phase).toBe('reveal');
    expect(p.state.players.C!.score).toBe(25);
    await p.send('A', 'next');
    expect(p.state.game).toBeNull();
  });

  it('finalde eşitlik unvanı paylaştırır; karakteri olmayan tek kişi oyunu kilitlemez', async () => {
    const all = ['A', 'B', 'C', 'D'], p = await play(all);
    await ready(p, all);
    for (const [by, to] of [['A', 'B'], ['B', 'C'], ['C', 'B'], ['D', 'C']] as const) await p.send(by, 'act', to);
    await p.send('A', 'next');
    await p.send('A', 'act', 'B');
    await p.send('D', 'act', 'C');
    expect([p.state.players.B!.score, p.state.players.C!.score]).toEqual([25, 25]);

    const q = await play(['A', 'B']);
    await q.advance(200_000);
    expect(game(q).phase).toBe('create');
    await q.send('A', 'next');
    expect(q.state.game).toBeNull();
  });
});

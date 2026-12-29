import { describe, expect, it } from 'vitest';
import { dealRoles, DURATIONS, roleDeck, type Role, type VampireData } from '../src/engine/games/vampire';
import { party } from './engine';

async function game(names = ['a', 'b', 'c', 'd', 'e']) {
  const p = party(names);
  await p.ready;
  await p.send(names[0]!, 'start_game', 'vampire');
  const d = () => p.state.game!.data as VampireData;
  const who = (r: Role) => Object.keys(d().roles).find((id) => d().roles[id] === r)!;
  return { p, d, who, names };
}

describe('vampir köylü', () => {
  it('rol dağılımı', () => {
    const roles = Object.values(dealRoles(['1', '2', '3', '4', '5', '6', '7', '8'], Math.random));
    expect(roles.filter((r) => r === 'vampire')).toHaveLength(2);
    for (const r of ['seer', 'judge', 'mayor'] as const) expect(roles.filter((x) => x === r)).toHaveLength(1);
  });

  it('roller oyuncu sayısına göre değişir', () => {
    const count = (n: number, r: Role) => roleDeck(n).filter((x) => x === r).length;
    for (let n = 1; n <= 16; n++) expect(roleDeck(n)).toHaveLength(n);
    expect(roleDeck(3)).toEqual(['vampire', 'seer', 'villager']);
    expect(roleDeck(4)).toEqual(['vampire', 'seer', 'judge', 'villager']);
    expect([count(4, 'mayor'), count(5, 'mayor')]).toEqual([0, 1]);
    expect([count(7, 'vampire'), count(8, 'vampire'), count(12, 'vampire'), count(16, 'vampire')]).toEqual([1, 2, 3, 4]);
  });

  it('roller aşamasında TV yalnızca dağılımı gösterir', async () => {
    const { p } = await game(['a', 'b', 'c']);
    expect(p.views().pub.game!.prompt!.replaceAll('\u00a0', ' ')).toContain('1 🧛 Vampir · 1 🔭 Kâhin · 1 🧑‍🌾 Köylü');
  });

  it('gece herkes aynı görünümü alır, süre sabit, sahte seçimler etkisiz', async () => {
    const { p, d, who, names } = await game();
    await p.advance(DURATIONS.roles);
    expect(d().phase).toBe('night');
    const view = p.views();
    for (const id of names) {
      const a = view.privates[id]!.game!.action!;
      expect([a.title, a.options.length]).toEqual(['Birini seç', 4]);
    }
    expect(JSON.stringify(view.pub)).not.toContain('Vampir');

    const vamp = who('vampire');
    const victim = who('villager');
    for (const id of names) await p.send(id, 'act', id === vamp ? victim : id === victim ? vamp : victim);
    await p.send(names[0]!, 'next'); // GM geceyi kısaltamaz
    expect(d().phase).toBe('night');
    await p.advance(DURATIONS.night - 1);
    expect(d().phase).toBe('night');
    await p.advance(1);
    expect(d().phase).toBe('dawn');
    expect(d().alive).not.toContain(victim);
    expect(d().alive).toContain(vamp);
    expect(p.views().privates[who('seer')]!.game!.role!.info!.length).toBe(1);
  });

  it('başkan çift oy, yargıç bir kez bozar, köy kazanınca puan ve roller açılır', async () => {
    const { p, d, who } = await game();
    const vamp = who('vampire');
    await p.advance(DURATIONS.roles);
    await p.advance(DURATIONS.night);
    await p.advance(DURATIONS.dawn);
    await p.advance(DURATIONS.day);
    // başkan + 1 oy vampire = 3; diğer 3 kişi başka hedefe = 3 -> berabere olmasın diye biri pas
    const others = d().alive.filter((id) => id !== who('mayor') && id !== vamp);
    await p.send(who('mayor'), 'act', vamp);
    await p.send(vamp, 'act', others[0]!);
    await p.send(others[0]!, 'act', 'skip');
    await p.send(others[1]!, 'act', 'skip');
    await p.send(others[2]!, 'act', vamp);
    expect(d().phase).toBe('verdict');
    await p.send(who('judge'), 'act', 'veto');
    await p.advance(DURATIONS.verdict);
    expect(d().alive).toContain(vamp);
    expect(d().judgeUsed).toBe(true);

    await p.advance(DURATIONS.night);
    await p.advance(DURATIONS.dawn);
    await p.advance(DURATIONS.day);
    for (const id of d().alive) await p.send(id, 'act', id === vamp ? 'skip' : vamp);
    await p.send(who('judge'), 'act', 'veto');
    await p.advance(DURATIONS.verdict);
    expect(d().winner).toBe('village');
    expect(p.state.players[who('judge')]!.score).toBe(20);
    expect(p.state.players[vamp]!.score).toBe(0);
    expect(p.views().pub.game!.reveal!.lines).toHaveLength(5);
  });
});

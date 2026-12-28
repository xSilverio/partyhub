import { describe, expect, it } from 'vitest';
import { libraryStore, parseLibrary, serializeLibrary } from '../src/questions/library';
import { party } from './engine';
import { memoryKV } from './helpers';

async function dare() {
  const p = party(['a', 'b', 'c']);
  await p.ready;
  p.partnerDares = true;
  await p.send('a', 'start_game', 'truth_or_dare');
  await p.send('a', 'act', 'dare');
  return p;
}

describe('eşli cesaret görevi', () => {
  it('GM eşi seçer; tamamlanınca eş yarım puan alır', async () => {
    const p = await dare();
    await p.send('b', 'act', 'c'); // GM değil
    expect(p.views().privates.a!.game!.action!.options!.map((o) => o.value)).toEqual(['b', 'c']);
    await p.send('a', 'act', 'b');
    expect(p.views().pub.game!.title).toContain('a & b');
    await p.send('a', 'act', 'done');
    expect([p.state.players.a!.score, p.state.players.b!.score, p.state.players.c!.score]).toEqual([15, 8, 0]);
  });
  it('seçilen kişi reddederse GM başkasını seçer', async () => {
    const p = await dare();
    await p.send('a', 'act', 'b');
    await p.send('b', 'act', 'decline');
    expect(p.views().privates.a!.game!.action!.options!.map((o) => o.value)).toEqual(['c']);
  });
  it('"@" işareti içe ve dışa aktarmada korunur', () => {
    const lib = parseLibrary('{"truth_or_dare":{"soft":{"dare":{"1":["@Seçilen kişiyi taklit et."]}}}}');
    expect(lib.pools.truth_or_dare.soft.dare[0]).toEqual({ text: 'Seçilen kişiyi taklit et.', x: 1, partner: true });
    expect(serializeLibrary(lib)).toContain('"@Seçilen kişiyi taklit et."');
    expect(libraryStore(memoryKV()).export()).toContain('"@Seçilen kişiyle');
  });
});

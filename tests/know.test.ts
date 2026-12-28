import { describe, expect, it } from 'vitest';
import { libraryStore } from '../src/questions/library';
import { memoryKV } from './helpers';
import { party } from './engine';

async function start(names = ['Ada', 'Bora', 'Cem']) {
  const p = party(names);
  await p.ready;
  await p.send('Ada', 'start_game', 'know');
  return p;
}
const data = (p: Awaited<ReturnType<typeof start>>) => p.state.game!.data;

describe('Beni Tanıyor musun?', () => {
  it('havuz 16 oyuncuya yetecek kadar ve şıklar benzersiz', () => {
    expect(libraryStore(memoryKV()).get().know.length).toBeGreaterThanOrEqual(48);
    for (const q of libraryStore(memoryKV()).get().know) expect(new Set(q.options).size).toBe(4);
  });

  it('yalnızca GM başlatır; kişi başı 3 soru, sırayla', async () => {
    const p = party(['Ada', 'Bora']);
    await p.ready;
    await p.send('Bora', 'start_game', 'know');
    expect(p.state.game).toBeNull();
    await p.send('Ada', 'start_game', 'know');
    expect(data(p).turns.map((t: any) => t.subject)).toEqual(['Ada', 'Bora', 'Ada', 'Bora', 'Ada', 'Bora']);
    expect(new Set(data(p).turns.map((t: any) => t.q)).size).toBe(6);
  });

  it('cevaplar ifşaya kadar gizli; doğru tahmin puan ve yüzde verir', async () => {
    const p = await start();
    const [right, wrong] = data(p).turns[0].options;
    await p.send('Ada', 'act', right);
    await p.send('Bora', 'act', right);
    let v = p.views();
    expect(v.pub.game!.title).toContain('Ada');
    expect(v.pub.game!.reveal).toBeUndefined();
    expect(v.privates.Cem!.game!.action!.selected).toBeUndefined();
    await p.send('Cem', 'act', wrong);
    v = p.views();
    expect(v.pub.game!.reveal!.lines[0]!.names).toEqual(['Bora']);
    expect(p.state.players.Bora!.score).toBe(10);
    expect(p.state.players.Cem!.score).toBe(0);
    expect(p.state.players.Ada!.score).toBe(0);
  });

  it('sonunda kim kimi ne kadar tanıyor çıkar ve oyun kapanır', async () => {
    const p = await start(['Ada', 'Bora']);
    for (let i = 0; i < 6; i++) {
      const t = data(p).turns[i];
      const other = t.subject === 'Ada' ? 'Bora' : 'Ada';
      await p.send(t.subject, 'act', t.options[0]);
      // Bora hep bilir, Ada hiç bilemez.
      await p.send(other, 'act', t.options[other === 'Bora' ? 0 : 1]);
      await p.send('Ada', 'next');
    }
    const v = p.views();
    const lines = v.pub.game!.reveal!.lines;
    expect(lines.find((l) => l.label === 'Bora')!.names).toEqual(['Ada %100']);
    expect(lines.find((l) => l.label === 'Ada')!.names).toEqual(['Bora %0']);
    expect(v.privates.Ada!.game!.info![0]).toContain('Bora (%100)');
    await p.send('Ada', 'next');
    expect(p.state.game).toBeNull();
    expect(p.state.summary!.rows[0]).toMatchObject({ id: 'Bora', points: 30 });
  });

  it('sorulan kişi ayrılırsa sorusu atlanır; cevap vermezse sayılmaz', async () => {
    const p = await start();
    await p.send('Ada', 'next'); // kimse cevaplamadan ifşa
    expect(data(p).stats).toEqual({});
    await p.send('Ada', 'next'); // Bora'nın sorusu
    await p.send('Bora', 'leave');
    expect(data(p).turns[data(p).at].subject).toBe('Cem');
    expect(data(p).phase).toBe('ask');
  });
});

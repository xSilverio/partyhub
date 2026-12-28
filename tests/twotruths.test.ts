import { describe, expect, it } from 'vitest';
import { party } from './engine';

const names = ['Ada', 'Bora', 'Cem'];

async function started() {
  const p = party(names);
  await p.ready;
  await p.send('Ada', 'start_game', 'twotruths');
  for (const n of names) for (const line of ['doğru bir', 'doğru iki', 'yalan']) await p.send(n, 'act', `${n} ${line}`);
  return p;
}
type Party = Awaited<ReturnType<typeof started>>;
const ownerOf = (p: Party) => names.find((n) => p.views().pub.game!.title!.includes(n))!;
const lieOf = (p: Party, id: string) => p.views().privates[id]!.game!.action!.options.find((o) => o.label.endsWith('yalan'))!.value;

describe('İki Doğru Bir Yalan', () => {
  it('yalanı bulan ve kandıran puan alır', async () => {
    const p = await started();
    expect(p.views().pub.game!.phase).toBe('guess');
    const owner = ownerOf(p);
    expect(p.views().privates[owner]!.game!.action).toBeUndefined();
    const [a, b] = names.filter((n) => n !== owner) as [string, string];
    const lie = lieOf(p, a);
    await p.send(a, 'act', lie);
    await p.send(b, 'act', lie === '0' ? '1' : '0');
    expect(p.views().pub.game!.reveal!.title).toContain(`${owner} yalan`);
    expect(p.state.players[a]!.score).toBe(10);
    expect(p.state.players[b]!.score).toBe(0);
    expect(p.state.players[owner]!.score).toBe(5);
  });

  it('herkes anlatınca yeni yazma turu başlar', async () => {
    const p = await started();
    for (let i = 0; i < 6; i++) await p.send('Ada', 'next');
    expect(p.views().pub.game!.phase).toBe('write');
    expect(p.state.game!.round).toBe(2);
  });

  it('yazar ayrılınca sıradakine geçilir', async () => {
    const p = await started();
    const owner = ownerOf(p);
    await p.send(owner, 'leave');
    expect(p.views().pub.game!.phase).toBe('guess');
    expect(ownerOf(p)).not.toBe(owner);
  });

  it('baştan yazılabilir, aynı cümle iki kez sayılmaz', async () => {
    const p = party(names);
    await p.ready;
    await p.send('Ada', 'start_game', 'twotruths');
    await p.send('Ada', 'act', 'bir');
    await p.send('Ada', 'act', 'Bir');
    expect(p.views().privates.Ada!.game!.info).toHaveLength(1);
    await p.send('Ada', 'act', 'redo');
    expect(p.views().privates.Ada!.game!.info).toHaveLength(0);
  });
});

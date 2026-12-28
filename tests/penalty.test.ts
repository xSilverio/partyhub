import { describe, expect, it } from 'vitest';
import { party } from './engine';

const names = ['Ada', 'Bora', 'Cem'];

async function nhie(mode?: string) {
  const p = party(names);
  await p.ready;
  if (mode) await p.send('Ada', 'set_penalty', mode);
  await p.send('Ada', 'start_game', 'nhie');
  await p.send('Ada', 'act', 'no');
  await p.send('Bora', 'act', 'yes');
  await p.send('Cem', 'act', 'no');
  return p;
}

describe('cezalar', () => {
  it('yaptım diyene ceza verilir, sonraki turda silinir', async () => {
    const p = await nhie('shot');
    expect(p.views().pub.penalties).toMatchObject([{ name: 'Bora' }]);
    expect(p.views().pub.penalties[0]!.text).toContain('shot');
    await p.send('Ada', 'next');
    expect(p.views().pub.penalties).toEqual([]);
  });

  it('GM kapatınca ceza yok; GM olmayan değiştiremez', async () => {
    expect((await nhie('off')).views().pub.penalties).toEqual([]);
    const p = await nhie();
    await p.send('Bora', 'set_penalty', 'off');
    expect(p.views().pub.penaltyMode).toBe('mix');
  });

  it('1v1 kaybedeni cezasını düello sonucunda görür', async () => {
    const p = party(names);
    await p.ready;
    await p.send('Ada', 'duel_challenge', 'Bora');
    await p.send('Bora', 'duel_respond', 'accept');
    await p.send('Ada', 'duel_pick', 'rock');
    await p.send('Bora', 'duel_pick', 'scissors');
    expect(p.views().privates.Bora!.duel!.info).toHaveLength(2);
    expect(p.views().privates.Ada!.duel!.info).toHaveLength(1);
  });
});

import { describe, expect, it } from 'vitest';
import { party } from './engine';

const names = ['Ada', 'Bora'];

async function answered() {
  const p = party(names);
  await p.ready;
  await p.send('Ada', 'start_game', 'nhie');
  for (const n of names) await p.send(n, 'act', 'yes');
  return p;
}

describe('otomatik geçiş', () => {
  it('herkes cevapladıktan 10 saniye sonra sıradakine geçer', async () => {
    const p = await answered();
    expect(p.views().pub.game!.auto).toBe(true);
    await p.advance(9000);
    expect(p.state.game!.round).toBe(1);
    await p.advance(1500);
    expect(p.state.game!.round).toBe(2);
    expect(p.views().pub.game!.deadline).toBeUndefined();
  });

  it('GM durdurunca kalan süre korunur, sürdürünce oradan devam eder', async () => {
    const p = await answered();
    await p.advance(4000);
    await p.send('Bora', 'toggle_pause');
    expect(p.views().pub.game!.paused).toBeUndefined();
    await p.send('Ada', 'toggle_pause');
    await p.advance(60000);
    expect(p.state.game!.round).toBe(1);
    expect(p.views().pub.game!.left).toBe(6);
    await p.send('Ada', 'toggle_pause');
    await p.advance(5000);
    expect(p.state.game!.round).toBe(1);
    await p.advance(1500);
    expect(p.state.game!.round).toBe(2);
  });

  it('vampir köylü süresi de durur', async () => {
    const p = party(names);
    await p.ready;
    await p.send('Ada', 'start_game', 'vampire');
    await p.send('Ada', 'toggle_pause');
    await p.advance(120000);
    expect(p.views().pub.game!.phase).toBe('roles');
    expect(p.views().pub.game!.left).toBe(15);
  });
});

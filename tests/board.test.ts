import { describe, expect, it } from 'vitest';
import { party } from './engine';

describe('TV panosu', () => {
  it('kim cevapladı görünür, ne seçtiği görünmez; puanlar sonuçta gelir', async () => {
    const p = party(['Ada', 'Bora']);
    await p.ready;
    await p.send('Ada', 'start_game', 'nhie');
    await p.send('Ada', 'act', 'yes');
    let pub = p.views().pub;
    expect(pub.started).toBe(true);
    expect(pub.game!.answered).toEqual(['Ada']);
    expect(pub.game!.gained).toEqual({});
    await p.send('Bora', 'act', 'no');
    pub = p.views().pub;
    expect(pub.game!.answered).toBeUndefined();
    expect(pub.game!.gained!.Ada).toBeGreaterThan(0);
  });

  it('karekodu yalnızca GM açıp kapatır', async () => {
    const p = party(['Ada', 'Bora']);
    await p.ready;
    await p.send('Bora', 'toggle_qr');
    expect(p.views().pub.qr).toBe(false);
    await p.send('Ada', 'toggle_qr');
    expect(p.views().pub.qr).toBe(true);
  });

  it('gizli bilgi ele verecek aşamalarda puan ve cevaplayan listesi yok', async () => {
    const p = party(['Ada', 'Bora', 'Cem', 'Deniz']);
    await p.ready;
    await p.send('Ada', 'start_game', 'vampire');
    const game = p.views().pub.game!;
    expect(game.gained).toBeUndefined();
    expect(game.answered).toBeUndefined();
  });

  it('Vampir Köylü bitince puanlar panoya gelir', async () => {
    const p = party(['Ada', 'Bora', 'Cem', 'Deniz']);
    await p.ready;
    await p.send('Ada', 'start_game', 'vampire');
    for (const n of ['Deniz', 'Cem', 'Bora']) if (p.views().pub.game!.phase !== 'end') await p.send(n, 'leave');
    const game = p.views().pub.game!;
    expect(game.phase).toBe('end');
    expect(game.gained).toBeDefined();
  });
});

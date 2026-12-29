import { describe, expect, it } from 'vitest';
import { HOST_ID } from '../src/engine/helpers';
import { party } from './engine';

describe('bekleme odası', () => {
  it('GM başlatana kadar oyun, 1v1 ve Ice Breaker açılmaz', async () => {
    const p = party(['Ada', 'Bora'], { lobby: true });
    await p.ready;
    await p.send('Ada', 'start_game', 'nhie');
    await p.send('Ada', 'duel_challenge', 'Bora');
    await p.send('Ada', 'ice_start', 'Bora');
    await p.send('Ada', 'final_start');
    let pub = p.views().pub;
    expect([pub.started, pub.game, pub.duels, pub.ices, pub.final]).toEqual([false, null, [], [], null]);
    await p.send('Bora', 'start_party');
    expect(p.views().pub.started).toBe(false);
    await p.send('Ada', 'start_party');
    await p.send('Ada', 'start_game', 'nhie');
    pub = p.views().pub;
    expect(pub.started).toBe(true);
    expect(pub.game).not.toBeNull();
  });

  it('TV tercihlerini yalnızca GM ve TV değiştirir, bozuk değer yok sayılır', async () => {
    const p = party(['Ada', 'Bora']);
    await p.ready;
    await p.send('Bora', 'tv_set', 'text:150');
    await p.send('Ada', 'tv_set', 'volume:40');
    await p.send('Ada', 'tv_set', 'text:999');
    await p.send(HOST_ID, 'tv_set', 'device:tablet');
    expect(p.views().pub.tv).toEqual({ volume: 40, device: 'tablet' });
    await p.send('Bora', 'toggle_tv_settings');
    expect(p.views().pub.tvSettings).toBe(false);
  });
});

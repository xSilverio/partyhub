import { describe, expect, it } from 'vitest';
import { parseCollection } from '../src/jukebox/tracks';
import { party } from './engine';

const ID = '37i9dQZF1DXcBWIGoYBM5M';

describe('GM müzik', () => {
  it('liste ve albüm bağlantıları tanınır', () => {
    expect(parseCollection(`https://open.spotify.com/playlist/${ID}?si=abc`)).toBe(`spotify:playlist:${ID}`);
    expect(parseCollection(`https://open.spotify.com/intl-tr/album/${ID}`)).toBe(`spotify:album:${ID}`);
    expect(parseCollection(`spotify:playlist:${ID}`)).toBe(`spotify:playlist:${ID}`);
    expect(parseCollection(`https://open.spotify.com/track/${ID}`)).toBeNull();
    expect(parseCollection('https://spotify.link/abc')).toBeNull();
  });

  it('listeyi yalnızca GM, TV bağlıyken koyabilir', async () => {
    const p = party(['Ada', 'Bora']);
    await p.ready;
    await p.send('Ada', 'jb_playlist', `spotify:playlist:${ID}`);
    expect(p.views().pub.jukebox.error).toContain('bağlı değil');
    await p.send('host', 'jb_spotify', '1');
    await p.send('Bora', 'jb_playlist', `spotify:playlist:${ID}`);
    expect(p.views().pub.jukebox.playlist).toBeNull();
    await p.send('Ada', 'jb_playlist', `spotify:playlist:${ID}`);
    expect(p.views().pub.jukebox.playlist!.uri).toBe(`spotify:playlist:${ID}`);
    await p.send('Ada', 'jb_playlist', '');
    expect(p.views().pub.jukebox.playlist).toBeNull();
  });
});

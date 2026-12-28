import { describe, expect, it } from 'vitest';
import { challengeFor } from '../src/jukebox/spotify';
import { parseTrack } from '../src/jukebox/tracks';
import { party } from './engine';

describe('jukebox', () => {
  it('yalnızca tanınan bağlantılar', () => {
    expect(parseTrack('https://youtu.be/dQw4w9WgXcQ?t=3')).toEqual({ source: 'youtube', ref: 'dQw4w9WgXcQ' });
    expect(parseTrack('https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=x')?.ref).toBe('dQw4w9WgXcQ');
    expect(parseTrack('https://open.spotify.com/intl-tr/track/4cOdK2wGLETKBW3PvgPWqT?si=1')?.source).toBe('spotify');
    expect(parseTrack('https://evil.example/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(parseTrack('merhaba')).toBeNull();
  });
  it('kuyruk: ekle, ilerle, yetki', async () => {
    const p = party(['a', 'b']);
    await p.ready;
    await p.send('b', 'jb_add', 'https://youtu.be/dQw4w9WgXcQ');
    await p.send('b', 'jb_add', 'local:yok.mp3');
    await p.send('b', 'jb_add', 'https://youtu.be/aaaaaaaaaaa');
    expect(p.state.jukebox.queue).toHaveLength(1);
    await p.send('b', 'jb_next');
    expect(p.state.jukebox.current!.ref).toBe('dQw4w9WgXcQ');
    await p.send('host', 'jb_ended', p.state.jukebox.current!.id);
    expect(p.state.jukebox.current!.ref).toBe('aaaaaaaaaaa');
  });
  it('PKCE challenge (RFC 7636 örneği)', async () => {
    expect(await challengeFor('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });
});

describe('final', () => {
  it('sıra, kırılım, timeline, podyum ve yeni parti', async () => {
    const p = party(['a', 'b']);
    await p.ready;
    await p.send('a', 'start_game', 'nhie');
    await p.send('a', 'act', 'yes');
    await p.send('b', 'act', 'no');
    await p.send('a', 'end_game');
    await p.send('b', 'final_start');
    expect(p.views().pub.final).toBeNull();
    await p.send('a', 'final_start');
    const f = p.views().pub.final!;
    expect(f.ai).toBe(false);
    expect(f.breakdowns).toEqual([{ game: 'nhie', rows: [{ name: 'a', points: 10 }] }]);
    expect(f.timeline.length).toBe(p.state.timeline.length);
    expect(f.timeline.some((e) => e.highlight)).toBe(true);
    expect(f.podium[0]).toEqual({ name: 'a', score: 10 });
    for (let i = 0; i < 5; i++) await p.send('a', 'final_next');
    expect(p.views().pub.final!.step).toBe(4);
    await p.send('a', 'new_party');
    expect(p.state.players.a!.score).toBe(0);
    expect(p.views().pub.final).toBeNull();
  });
});

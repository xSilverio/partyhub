import { describe, expect, it } from 'vitest';
import { createEngine } from '../src/engine/engine';
import { EXTENSIONS, MODULES } from '../src/engine/games';
import { newState, type Ctx } from '../src/engine/state';
import { positionAt } from '../src/ui/now-bar';

const REF = '4cOdK2wGLETKBW3PvgPWqT';

function setup() {
  const engine = createEngine(MODULES, EXTENSIONS);
  const state = newState('TEST');
  const queued: string[] = [];
  const ctx: Ctx = {
    queueTrack: async (id) => void queued.push(id),
    state,
    now: 1000,
    rng: () => 0,
    draw: async () => ({ text: 'x', source: 'json', x: 1 }),
    searchTracks: async (q) => [{ ref: REF, title: q, artist: 'Sanatçı' }],
  };
  const send = (playerId: string, type: string, value = '') =>
    engine.apply(ctx, { id: '1', playerId, type, payload: { value, name: value }, at: 1000 });
  return { engine, state, send, queued };
}

describe('spotify arama', () => {
  it('sonuç yalnızca arayana görünür; seçim Spotify sırasına gider, sitede tutulmaz', async () => {
    const { engine, state, send, queued } = setup();
    await send('a', 'join', 'Ada');
    await send('b', 'join', 'Bora');
    await send('b', 'jb_search', 'kuzu');
    expect(state.jukebox.searches!.b!.error).toContain('bağlı değil');
    await send('b', 'jb_spotify', '1'); // yalnızca TV açabilir
    expect(state.jukebox.spotify).toBeUndefined();
    await send('host', 'jb_spotify', '1');
    await send('b', 'jb_search', 'kuzu');
    const v = engine.views(state, {});
    expect(v.privates.b!.search!.results[0]!.title).toBe('kuzu');
    expect(v.privates.a!.search).toBeUndefined();
    expect(JSON.stringify(v.pub)).not.toContain('kuzu');
    await send('a', 'jb_pick', REF); // başkasının sonucu seçilemez
    expect(state.jukebox.current).toBeNull();
    await send('b', 'jb_pick', REF);
    expect(queued).toEqual([REF]);
    expect(state.jukebox.current).toBeNull();
    expect(state.jukebox.queue).toEqual([]);
    await send('a', 'jb_add', `https://open.spotify.com/track/${REF}`);
    expect(queued).toEqual([REF, REF]);
  });

  it('çalan şarkı yalnızca anlamlı değişiklikte güncellenir', async () => {
    const { state, send } = setup();
    const now = { title: 't', artist: 'a', progress: 10000, duration: 200000, playing: true, at: 1000 };
    await send('host', 'jb_now', JSON.stringify(now));
    await send('host', 'jb_now', JSON.stringify({ ...now, progress: 13100, at: 4000 }));
    expect(state.jukebox.now!.at).toBe(1000);
    await send('host', 'jb_now', JSON.stringify({ ...now, progress: 90000, at: 7000 }));
    expect(state.jukebox.now!.progress).toBe(90000);
    await send('host', 'jb_now');
    expect(state.jukebox.now).toBeNull();
  });

  it('konum hesabı sınırlar içinde kalır', () => {
    const now = { title: 't', artist: 'a', progress: 5000, duration: 8000, playing: true, at: 0 };
    expect(positionAt(now, 1000)).toBe(6000);
    expect(positionAt(now, 60000)).toBe(8000);
    expect(positionAt({ ...now, playing: false }, 60000)).toBe(5000);
  });
});

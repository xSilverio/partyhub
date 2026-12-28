// Jukebox kuyruğu: telefonlar ister, TV çalar.
import type { Extension } from '../engine/engine';
import { HOST_ID, isGm, log, nameOf } from '../engine/helpers';
import type { HostState, NowPlaying, Track } from '../engine/state';
import { randomToken } from '../net/ids';
import { parseTrack } from './tracks';

export const QUEUE_MAX = 30;

function advance(state: HostState) {
  state.jukebox.current = state.jukebox.queue.shift() ?? null;
}

function enqueue(state: HostState, track: Omit<Track, 'id'>, log_: () => void) {
  const jb = state.jukebox;
  if (jb.queue.length >= QUEUE_MAX) return;
  jb.queue.push({ id: randomToken(4), ...track });
  log_();
  if (!jb.current) advance(state);
}

/** Yalnızca anlamlı değişiklikte (parça, duraklatma, sarma) durum güncellenir. */
function sameMoment(a: NowPlaying, b: NowPlaying): boolean {
  const expected = a.progress + (a.playing ? b.at - a.at : 0);
  return a.title === b.title && a.artist === b.artist && a.playing === b.playing && Math.abs(expected - b.progress) < 2500;
}

export const jukeboxExtension: Extension = {
  async command(ctx, cmd) {
    const { state } = ctx;
    const jb = state.jukebox;
    const id = cmd.playerId;
    const value = typeof cmd.payload.value === 'string' ? cmd.payload.value : '';
    switch (cmd.type) {
      case 'jb_add': {
        // "local:Dosya adı" yalnızca TV'nin yayınladığı kitaplıktan olabilir.
        const file = value.startsWith('local:') ? value.slice(6) : null;
        const parsed = file !== null ? (jb.library.includes(file) ? ({ source: 'local', ref: file } as const) : null) : parseTrack(value);
        if (!parsed) {
          state.notice = 'Geçerli bir YouTube veya Spotify parça bağlantısı girin.';
          return true;
        }
        const label = parsed.source === 'local' ? parsed.ref : parsed.source === 'youtube' ? 'YouTube parçası' : 'Spotify parçası';
        enqueue(state, { ...parsed, label, by: nameOf(state, id) }, () =>
          log(ctx, 'jukebox', `${nameOf(state, id)} Jukebox'a parça ekledi.`),
        );
        return true;
      }
      case 'jb_search': {
        const q = value.trim().slice(0, 80);
        if (!q || id === HOST_ID) return true;
        const searches = (jb.searches ??= {});
        try {
          if (!ctx.searchTracks || !jb.spotify) throw new Error('TV Spotify\'a bağlı değil.');
          searches[id] = { q, results: await ctx.searchTracks(q) };
        } catch (e) {
          searches[id] = { q, results: [], error: (e as Error).message };
        }
        return true;
      }
      case 'jb_pick': {
        // Yalnızca oyuncunun kendi arama sonuçlarından; etiket TV'den gelir.
        const hit = jb.searches?.[id]?.results.find((r) => r.ref === value);
        if (!hit) return true;
        const label = `${hit.title} – ${hit.artist}`.slice(0, 80);
        enqueue(state, { source: 'spotify', ref: hit.ref, label, by: nameOf(state, id) }, () =>
          log(ctx, 'jukebox', `${nameOf(state, id)} Jukebox'a “${label}” ekledi.`),
        );
        delete jb.searches![id];
        return true;
      }
      case 'jb_spotify':
        if (id === HOST_ID) {
          jb.spotify = value === '1';
          if (!jb.spotify) jb.now = null;
        }
        return true;
      case 'jb_now':
        if (id === HOST_ID) {
          const next = value ? (JSON.parse(value) as NowPlaying) : null;
          if (!next || !jb.now || !sameMoment(jb.now, next)) jb.now = next;
        }
        return true;
      case 'jb_next':
        if (isGm(state, id)) advance(state);
        return true;
      case 'jb_ended':
        if (id === HOST_ID && jb.current?.id === value) advance(state);
        return true;
      case 'jb_remove': {
        const t = jb.queue.find((x) => x.id === value);
        if (t && (isGm(state, id) || t.by === nameOf(state, id))) jb.queue = jb.queue.filter((x) => x !== t);
        return true;
      }
      case 'jb_title': {
        const [trackId = '', ...rest] = value.split('|');
        const track: Track | null = jb.current;
        const title = rest.join('|').slice(0, 80);
        if (id === HOST_ID && track?.id === trackId && title) track.label = title;
        return true;
      }
      case 'jb_library':
        if (id === HOST_ID) {
          const names = cmd.payload.value ? (JSON.parse(value) as string[]) : [];
          jb.library = names.slice(0, 100);
        }
        return true;
      default:
        return false;
    }
  },
  gone(ctx, id) {
    delete ctx.state.jukebox.searches?.[id];
  },
  priv(state, id, view) {
    view.search = state.jukebox.searches?.[id];
  },
};

// Jukebox: Spotify istekleri Spotify'ın kendi sırasına eklenir; YouTube ve dosyaları TV sırayla çalar.
import type { Extension } from '../engine/engine';
import type { Ctx } from '../engine/state';
import { HOST_ID, isGm, log, nameOf } from '../engine/helpers';
import type { HostState, MusicControl, NowPlaying, SongSearch, Track } from '../engine/state';
import { randomToken } from '../net/ids';
import { parseCollection, parseTrack } from './tracks';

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

/** Sitede tutulmaz: sıradaki parçaya geçişi Spotify yapar. */
async function toSpotify(ctx: Ctx, ref: string, label: string, by: string) {
  const jb = ctx.state.jukebox;
  try {
    if (!ctx.queueTrack || !jb.spotify) throw new Error("TV Spotify'a bağlı değil.");
    // TV YouTube ya da dosya çalarken Spotify kendiliğinden başlamasın.
    await ctx.queueTrack(ref, !!jb.current);
    log(ctx, 'jukebox', `${by} Spotify sırasına ${label} ekledi.`);
  } catch (e) {
    jb.error = (e as Error).message;
    ctx.state.notice = `Şarkı eklenemedi: ${jb.error}`;
  }
}

/** Yalnızca anlamlı değişiklikte (parça, duraklatma, sarma) durum güncellenir. */
function sameMoment(a: NowPlaying, b: NowPlaying): boolean {
  const expected = a.progress + (a.playing ? b.at - a.at : 0);
  return a.title === b.title && a.artist === b.artist && a.playing === b.playing && a.shuffle === b.shuffle && Math.abs(expected - b.progress) < 2500;
}

/** Oyuncu başına en son arama. */
const latest = new Map<string, string>();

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
        if (parsed.source === 'spotify') {
          await toSpotify(ctx, parsed.ref, 'bir parça', nameOf(state, id));
          return true;
        }
        const label = parsed.source === 'local' ? parsed.ref : 'YouTube parçası';
        enqueue(state, { ...parsed, label, by: nameOf(state, id) }, () =>
          log(ctx, 'jukebox', `${nameOf(state, id)} Jukebox'a parça ekledi.`),
        );
        return true;
      }
      case 'jb_search': {
        const q = value.trim().slice(0, 80);
        if (!q || id === HOST_ID) return true;
        const searches = (jb.searches ??= {});
        if (!ctx.searchTracks || !jb.spotify) {
          searches[id] = { q, results: [], error: 'TV Spotify\'a bağlı değil.' };
          return true;
        }
        // Ağ beklenmez; sonuç sonraki turda yayınlanır. Yalnızca en son aramanınki yazılır.
        latest.set(id, q);
        const done = (found: Omit<SongSearch, 'q'>) => void (latest.get(id) === q && (searches[id] = { q, ...found }));
        ctx.searchTracks(q).then(
          (results) => done({ results }),
          (e: Error) => done({ results: [], error: e.message }),
        );
        return true;
      }
      case 'jb_pick': {
        // Yalnızca oyuncunun kendi arama sonuçlarından; etiket TV'den gelir.
        const hit = jb.searches?.[id]?.results.find((r) => r.ref === value);
        if (!hit) return true;
        const label = `${hit.title} – ${hit.artist}`.slice(0, 80);
        delete jb.searches![id];
        jb.error = '';
        await toSpotify(ctx, hit.ref, `“${label}”`, nameOf(state, id));
        return true;
      }
      case 'jb_playlist': {
        if (!isGm(state, id)) return true;
        jb.error = '';
        if (!value) {
          jb.playlist = null;
          await ctx.controlMusic?.('pause').catch(() => undefined);
          return true;
        }
        const uri = parseCollection(value);
        if (!uri) jb.error = 'Spotify liste ya da albüm bağlantısı girin (open.spotify.com/playlist/…).';
        else if (!jb.spotify) jb.error = "TV Spotify'a bağlı değil.";
        else {
          jb.playlist = { uri, name: uri.includes(':album:') ? 'Spotify albümü' : 'Spotify listesi', nonce: randomToken(4) };
          log(ctx, 'jukebox', `${nameOf(state, id)} arka plan listesini değiştirdi.`);
        }
        return true;
      }
      case 'jb_playlist_name': {
        const [nonce = '', ...rest] = value.split('|');
        const name = rest.join('|').slice(0, 80);
        if (id === HOST_ID && jb.playlist?.nonce === nonce && name) jb.playlist.name = name;
        return true;
      }
      case 'jb_control': {
        if (!isGm(state, id) || !['toggle', 'next', 'prev', 'shuffle'].includes(value)) return true;
        jb.error = '';
        // Sıradaki istek varken "sonraki" kuyruğu ilerletir.
        if (value === 'next' && jb.current) return advance(state), true;
        try {
          if (!ctx.controlMusic || !jb.spotify) throw new Error("TV Spotify'a bağlı değil.");
          await ctx.controlMusic(value as MusicControl);
        } catch (e) {
          jb.error = (e as Error).message;
        }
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

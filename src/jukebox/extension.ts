// Jukebox kuyruğu: telefonlar ister, TV çalar.
import type { Extension } from '../engine/engine';
import { HOST_ID, isGm, log, nameOf } from '../engine/helpers';
import type { HostState, Track } from '../engine/state';
import { randomToken } from '../net/ids';
import { parseTrack } from './tracks';

export const QUEUE_MAX = 30;

function advance(state: HostState) {
  state.jukebox.current = state.jukebox.queue.shift() ?? null;
}

export const jukeboxExtension: Extension = {
  command(ctx, cmd) {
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
        if (jb.queue.length >= QUEUE_MAX) return true;
        const label = parsed.source === 'local' ? parsed.ref : parsed.source === 'youtube' ? 'YouTube parçası' : 'Spotify parçası';
        jb.queue.push({ id: randomToken(4), ...parsed, label, by: nameOf(state, id) });
        log(ctx, 'jukebox', `${nameOf(state, id)} Jukebox'a parça ekledi.`);
        if (!jb.current) advance(state);
        return true;
      }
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
};

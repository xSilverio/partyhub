import type { Track } from '../engine/state';

/** YouTube / Spotify bağlantısını doğrulanmış kimliğe çevirir; tanınmazsa null. */
export function parseTrack(input: string): Pick<Track, 'source' | 'ref'> | null {
  const s = input.trim();
  const sp = s.match(/^(?:spotify:track:|https?:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/)([A-Za-z0-9]{22})(?:[?#].*)?$/);
  if (sp) return { source: 'spotify', ref: sp[1]! };
  try {
    const url = new URL(s);
    const host = url.hostname.replace(/^(www|m|music)\./, '');
    let id: string | null | undefined;
    if (host === 'youtu.be') id = url.pathname.slice(1);
    else if (host === 'youtube.com') id = url.searchParams.get('v') ?? url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
    return id && /^[\w-]{11}$/.test(id) ? { source: 'youtube', ref: id } : null;
  } catch {
    return null;
  }
}

/** Spotify liste/albüm bağlantısı ya da URI'sinden çalınabilir bağlam adresi. */
export function parseCollection(input: string): string | null {
  const m = input.trim().match(/(?:open\.spotify\.com\/(?:intl-[\w-]+\/)?|^spotify:)(playlist|album)[/:]([A-Za-z0-9]{22})(?![A-Za-z0-9])/);
  return m ? `spotify:${m[1]}:${m[2]}` : null;
}

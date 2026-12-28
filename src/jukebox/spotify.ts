import type { SongResult } from '../engine/state';

// Spotify Authorization Code + PKCE (istemci sırrı yok). Oynatma için Premium ve açık bir Spotify cihazı gerekir.
const TOKEN = 'ph.spotify';
const PKCE = 'ph.spotify.pkce';
const CLIENT = 'ph.spotify.client';
const SCOPE = 'user-modify-playback-state user-read-playback-state';

interface Token {
  access: string;
  refresh: string;
  expires: number;
}

export const clientId = (): string =>
  localStorage.getItem(CLIENT) ?? (import.meta.env.VITE_SPOTIFY_CLIENT_ID as string | undefined) ?? '';
export const setClientId = (id: string) => localStorage.setItem(CLIENT, id.trim());
export const isConnected = () => !!localStorage.getItem(TOKEN);
export const logout = () => localStorage.removeItem(TOKEN);
/** Spotify panosuna eklenmesi gereken adres. */
export const redirectUri = () => location.origin + location.pathname;

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function challengeFor(verifier: string): Promise<string> {
  return b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
}

export async function login(): Promise<void> {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
  const state = b64url(crypto.getRandomValues(new Uint8Array(12)));
  localStorage.setItem(PKCE, JSON.stringify({ verifier, state }));
  const q = new URLSearchParams({
    client_id: clientId(), response_type: 'code', redirect_uri: redirectUri(), scope: SCOPE, state,
    code_challenge_method: 'S256', code_challenge: await challengeFor(verifier),
  });
  location.assign(`https://accounts.spotify.com/authorize?${q}`);
}

async function requestToken(body: Record<string, string>, oldRefresh = ''): Promise<Token> {
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId(), ...body }),
  });
  if (!res.ok) throw new Error(`spotify token ${res.status}`);
  const j = (await res.json()) as { access_token: string; refresh_token?: string; expires_in: number };
  const token = { access: j.access_token, refresh: j.refresh_token ?? oldRefresh, expires: Date.now() + (j.expires_in - 60) * 1000 };
  localStorage.setItem(TOKEN, JSON.stringify(token));
  return token;
}

/** Uygulama açılışında OAuth dönüşünü işler ve adresi #/tv'ye temizler. */
export async function handleRedirect(): Promise<void> {
  const q = new URLSearchParams(location.search);
  const saved = JSON.parse(localStorage.getItem(PKCE) ?? 'null') as { verifier: string; state: string } | null;
  if (!saved || q.get('state') !== saved.state) return;
  localStorage.removeItem(PKCE);
  const code = q.get('code');
  try {
    if (code) await requestToken({ grant_type: 'authorization_code', code, redirect_uri: redirectUri(), code_verifier: saved.verifier });
  } catch (e) {
    console.warn(e);
  }
  const party = sessionStorage.getItem('ph.lastParty');
  history.replaceState(null, '', `${location.pathname}#/tv${party ? `?oda=${party}` : ''}`);
}

let refreshing: Promise<Token> | null = null;

async function api(method: string, path: string, body?: unknown): Promise<Response> {
  let token = JSON.parse(localStorage.getItem(TOKEN) ?? 'null') as Token | null;
  if (!token) throw new Error('Spotify bağlı değil.');
  if (Date.now() > token.expires) {
    // Yoklama ve arama aynı anda yenilemesin: PKCE refresh token tek kullanımlıktır.
    refreshing ??= requestToken({ grant_type: 'refresh_token', refresh_token: token.refresh }, token.refresh).finally(() => (refreshing = null));
    token = await refreshing;
  }
  const res = await fetch(`https://api.spotify.com/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${token.access}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(6000),
  });
  if (res.status === 404) throw new Error('Açık bir Spotify cihazı yok. Spotify uygulamasında bir şarkı başlatıp tekrar deneyin.');
  if (res.status === 403) throw new Error('Spotify oynatma reddedildi (Premium gerekir).');
  if (!res.ok) throw new Error(`Spotify hata ${res.status}`);
  return res;
}

export const play = (trackId: string) => api('PUT', '/me/player/play', { uris: [`spotify:track:${trackId}`] });
export const pause = () => api('PUT', '/me/player/pause').catch(() => undefined);

interface ApiTrack {
  id: string;
  name: string;
  duration_ms: number;
  artists: { name: string }[];
  album?: { images?: { url: string }[] };
}

const artistsOf = (t: ApiTrack) => t.artists.map((a) => a.name).join(', ');

export async function search(query: string): Promise<SongResult[]> {
  const q = new URLSearchParams({ q: query, type: 'track', limit: '8' });
  const j = (await (await api('GET', `/search?${q}`)).json()) as { tracks?: { items: (ApiTrack | null)[] } };
  // Aynı şarkının albüm/tekli kopyaları tek satır olur.
  const seen = new Set<string>();
  return (j.tracks?.items ?? []).flatMap((t) => {
    if (!t) return [];
    const key = `${t.name}|${artistsOf(t)}`.toLocaleLowerCase('tr');
    if (seen.has(key)) return [];
    seen.add(key);
    // Görseller büyükten küçüğe gelir.
    return [{ ref: t.id, title: t.name, artist: artistsOf(t), image: t.album?.images?.at(-1)?.url }];
  });
}

export async function playback(): Promise<{ id?: string; title: string; artist: string; playing: boolean; progress: number; duration: number } | null> {
  const res = await api('GET', '/me/player');
  if (res.status === 204) return null;
  const j = (await res.json()) as { is_playing: boolean; progress_ms: number; item?: ApiTrack | null };
  return {
    id: j.item?.id,
    title: j.item?.name ?? '',
    artist: j.item?.artists ? artistsOf(j.item) : '',
    playing: j.is_playing,
    progress: j.progress_ms ?? 0,
    duration: j.item?.duration_ms ?? 0,
  };
}

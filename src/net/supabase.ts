// supabase-js yerine doğrudan PostgREST RPC: tablolar kapalı, yalnızca supabase/schema.sql fonksiyonları.
import { realtime } from './live';
import type { Inbox, Transport } from './transport';

export function supabaseTransport<Pub, Priv>(url: string, anonKey: string): Transport<Pub, Priv> {
  const base = url.replace(/\/+$/, '');
  async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    const headers: Record<string, string> = { apikey: anonKey, 'Content-Type': 'application/json' };
    // Eski JWT anon anahtarı Authorization'da da gönderilir; sb_publishable_ anahtarı gönderilmez.
    if (anonKey.startsWith('eyJ')) headers.Authorization = `Bearer ${anonKey}`;
    const res = await fetch(`${base}/rest/v1/rpc/${fn}`, { method: 'POST', headers, body: JSON.stringify(args), signal: AbortSignal.timeout(8000) });
    const text = await res.text();
    if (!res.ok) throw new Error(`supabase ${fn}: ${res.status} ${text}`);
    return (text ? JSON.parse(text) : null) as T;
  }
  return {
    kind: 'supabase',
    live: (code, on) => realtime(base, anonKey, code, on),
    createRoom: (code, hostToken) => rpc('create_room', { p_code: code, p_host_token: hostToken }),
    publish: (code, hostToken, pub, privates) =>
      rpc('publish_state', { p_code: code, p_host_token: hostToken, p_public: pub, p_privates: privates }),
    pull: (code, hostToken) => rpc<Inbox>('pull_commands', { p_code: code, p_host_token: hostToken }),
    send: (code, token, type, payload = {}) =>
      rpc('push_command', { p_code: code, p_token: token, p_type: type, p_payload: payload }),
    heartbeat: (code, token) => rpc('heartbeat', { p_code: code, p_token: token }),
    getPublic: (code) => rpc<Pub | null>('get_public', { p_code: code }),
    getPrivate: (code, token) => rpc<Priv | null>('get_private', { p_code: code, p_token: token }),
  };
}

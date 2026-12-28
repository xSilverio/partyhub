// sessionToken localStorage'da kalır; sayfa yenilense/kapansa da aynı oyuncu olarak dönülür.
// Yalnızca 'left' veya 'kicked' durumunda sıfırlanır. Token'lar oda başına saklanır:
// yanlış/başka bir oda kodu denemek eski odadaki kimliği kaybettirmez.
import type { PlayerStatus } from '../types';
import { randomToken } from './ids';
import type { KV } from './local';
import { HEARTBEAT_MS, poll, type Transport } from './transport';

export interface Session {
  sessionToken: string;
  code: string;
  name: string;
}

export function sessionStore(kv: KV = localStorage, slot = '') {
  const suffix = slot ? '.' + slot : '';
  const KEY = `ph.session${suffix}`;
  const TOKENS = `ph.tokens${suffix}`;
  const read = <T>(key: string, fallback: T): T => {
    try {
      return (JSON.parse(kv.getItem(key) ?? 'null') as T | null) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const load = () => read<Session | null>(KEY, null);
  const tokens = () => read<Record<string, string>>(TOKENS, {});
  return {
    load,
    /** Aynı odaya dönülüyorsa token korunur. */
    join(code: string, name: string): Session {
      const all = tokens();
      all[code] ??= randomToken();
      const session = { sessionToken: all[code], code, name };
      kv.setItem(TOKENS, JSON.stringify(all));
      kv.setItem(KEY, JSON.stringify(session));
      return session;
    },
    /** status 'active' veya bilinmiyorsa dokunmaz. */
    settle(status: PlayerStatus | undefined): boolean {
      if (status !== 'left' && status !== 'kicked') return false;
      const session = load();
      if (session) {
        const all = tokens();
        delete all[session.code];
        kv.setItem(TOKENS, JSON.stringify(all));
      }
      kv.removeItem(KEY);
      return true;
    },
  };
}

export function startHeartbeat(t: Transport, code: string, token: string): () => void {
  return poll(() => t.heartbeat(code, token), HEARTBEAT_MS);
}

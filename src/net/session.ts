// sessionToken localStorage'da kalır; sayfa yenilense/kapansa da aynı oyuncu olarak dönülür.
// Yalnızca 'left' veya 'kicked' durumunda sıfırlanır.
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
  const KEY = `ph.session${slot ? '.' + slot : ''}`;
  const load = (): Session | null => {
    try {
      return JSON.parse(kv.getItem(KEY) ?? 'null') as Session | null;
    } catch {
      return null;
    }
  };
  return {
    load,
    /** Aynı odaya dönülüyorsa token korunur. */
    join(code: string, name: string): Session {
      const prev = load();
      const session = { sessionToken: prev?.code === code ? prev.sessionToken : randomToken(), code, name };
      kv.setItem(KEY, JSON.stringify(session));
      return session;
    },
    /** status 'active' veya bilinmiyorsa dokunmaz. */
    settle(status: PlayerStatus | undefined): boolean {
      if (status !== 'left' && status !== 'kicked') return false;
      kv.removeItem(KEY);
      return true;
    },
  };
}

export function startHeartbeat(t: Transport, code: string, token: string): () => void {
  return poll(() => t.heartbeat(code, token), HEARTBEAT_MS);
}

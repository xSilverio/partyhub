import type { Command } from '../types';
import type { Live, Ping } from './live';

export interface Inbox {
  commands: Command[];
  /** playerId -> son heartbeat'ten beri geçen ms (sunucu saatiyle). */
  presence: Record<string, number>;
}

export const HEARTBEAT_MS = 5000;
export const OFFLINE_AFTER_MS = 16000;

export interface Transport<Pub = unknown, Priv = unknown> {
  readonly kind: 'local' | 'supabase' | 'firebase';
  /** Anlık bildirim kanalı; yoksa yalnızca yoklanır. */
  live?(code: string, on: (kind: Ping) => void): Live;
  /** Oda başkasına aitse 'room_taken' fırlatır; aynı host token ile tekrar çağrılabilir. */
  createRoom(code: string, hostToken: string): Promise<void>;
  publish(code: string, hostToken: string, pub: Pub, privates: Record<string, Priv>): Promise<void>;
  /** Parti TV'den silindi: içeriği siler, telefonlara haber verir. */
  closeRoom?(code: string, hostToken: string): Promise<void>;
  /** pull_commands: bekleyen komutları alır ve kuyruktan siler. */
  pull(code: string, hostToken: string): Promise<Inbox>;
  send(code: string, token: string, type: string, payload?: Record<string, unknown>): Promise<void>;
  heartbeat(code: string, token: string): Promise<void>;
  getPublic(code: string): Promise<Pub | null>;
  /** Yalnızca token sahibinin game_private_states satırı. */
  getPrivate(code: string, token: string): Promise<Priv | null>;
}

/**
 * Örtüşmeyen yoklama döngüsü; durdurma fonksiyonu döner.
 * `stop.now()` beklemeden bir tur daha çalıştırır (süren turun ardından).
 */
export function poll(fn: () => Promise<unknown>, ms: number | (() => number)) {
  let stopped = false;
  let busy = false;
  let again = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = async () => {
    clearTimeout(timer);
    busy = true;
    again = false;
    try {
      await fn();
    } catch (e) {
      console.warn('[sync]', e);
    }
    busy = false;
    if (!stopped) timer = setTimeout(run, again ? 0 : typeof ms === 'function' ? ms() : ms);
  };
  void run();
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
  };
  stop.now = () => {
    if (stopped) return;
    if (busy) again = true;
    else void run();
  };
  return stop;
}

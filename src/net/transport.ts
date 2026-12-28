import type { Command } from '../types';

export interface Inbox {
  commands: Command[];
  /** playerId -> son heartbeat'ten beri geçen ms (sunucu saatiyle). */
  presence: Record<string, number>;
}

export const HEARTBEAT_MS = 5000;
export const OFFLINE_AFTER_MS = 16000;

export interface Transport<Pub = unknown, Priv = unknown> {
  readonly kind: 'local' | 'supabase';
  /** Oda başkasına aitse 'room_taken' fırlatır; aynı host token ile tekrar çağrılabilir. */
  createRoom(code: string, hostToken: string): Promise<void>;
  publish(code: string, hostToken: string, pub: Pub, privates: Record<string, Priv>): Promise<void>;
  /** pull_commands: bekleyen komutları alır ve kuyruktan siler. */
  pull(code: string, hostToken: string): Promise<Inbox>;
  send(code: string, token: string, type: string, payload?: Record<string, unknown>): Promise<void>;
  heartbeat(code: string, token: string): Promise<void>;
  getPublic(code: string): Promise<Pub | null>;
  /** Yalnızca token sahibinin game_private_states satırı. */
  getPrivate(code: string, token: string): Promise<Priv | null>;
}

/** Örtüşmeyen yoklama döngüsü; durdurma fonksiyonu döner. */
export function poll(fn: () => Promise<unknown>, ms: number): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = async () => {
    try {
      await fn();
    } catch (e) {
      console.warn('[sync]', e);
    }
    if (!stopped) timer = setTimeout(run, ms);
  };
  void run();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

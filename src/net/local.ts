// Tek cihaz/tarayıcı için geliştirme adaptörü (sekmeler localStorage'ı paylaşır).
// Gizlilik garantisi YOKTUR; gerçek partide Supabase kullanılır.
import type { Command } from '../types';
import { playerIdFor, randomToken } from './ids';
import type { Transport } from './transport';

export type KV = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;

export function localTransport<Pub, Priv>(kv: KV = localStorage, now = () => Date.now()): Transport<Pub, Priv> {
  const read = <T>(k: string): T | null => {
    const v = kv.getItem(k);
    return v ? (JSON.parse(v) as T) : null;
  };
  const write = (k: string, v: unknown) => kv.setItem(k, JSON.stringify(v));
  const keys = (prefix: string) => {
    const out: string[] = [];
    for (let i = 0; i < kv.length; i++) {
      const k = kv.key(i);
      if (k?.startsWith(prefix)) out.push(k);
    }
    return out.sort();
  };
  const assertHost = async (code: string, hostToken: string) => {
    if (read<string>(`ph:room:${code}`) !== (await playerIdFor(hostToken))) throw new Error('forbidden');
  };

  return {
    kind: 'local',
    async createRoom(code, hostToken) {
      const owner = read<string>(`ph:room:${code}`);
      const me = await playerIdFor(hostToken);
      if (owner && owner !== me) throw new Error('room_taken');
      write(`ph:room:${code}`, me);
    },
    async publish(code, hostToken, pub, privates) {
      await assertHost(code, hostToken);
      write(`ph:pub:${code}`, pub);
      for (const [id, state] of Object.entries(privates)) write(`ph:priv:${code}:${id}`, state);
    },
    async pull(code, hostToken) {
      await assertHost(code, hostToken);
      const commands: Command[] = [];
      for (const k of keys(`ph:cmd:${code}:`)) {
        commands.push(read<Command>(k)!);
        kv.removeItem(k);
      }
      const presence: Record<string, number> = {};
      for (const k of keys(`ph:hb:${code}:`)) presence[k.split(':')[3]!] = now() - read<number>(k)!;
      return { commands, presence };
    },
    async send(code, token, type, payload = {}) {
      if (!read(`ph:room:${code}`)) throw new Error('no_room');
      const playerId = await playerIdFor(token);
      const id = `${String(now()).padStart(15, '0')}-${randomToken(4)}`;
      write(`ph:cmd:${code}:${id}`, { id, playerId, type, payload, at: now() } satisfies Command);
    },
    async heartbeat(code, token) {
      write(`ph:hb:${code}:${await playerIdFor(token)}`, now());
    },
    async getPublic(code) {
      return read<Pub>(`ph:pub:${code}`);
    },
    async getPrivate(code, token) {
      return read<Priv>(`ph:priv:${code}:${await playerIdFor(token)}`);
    },
  };
}

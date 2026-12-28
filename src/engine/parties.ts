// TV'de kayıtlı partiler. Her parti kendi anahtarında durur: iki sekme farklı partiyi yürütebilir.
import { randomToken, roomCode } from '../net/ids';
import type { KV } from '../net/local';
import { newState, type HostState } from './state';

export interface Party {
  hostToken: string;
  state: HostState;
  updatedAt: number;
}

const PREFIX = 'ph.party.';
/** Eski tek partili kayıt. */
const LEGACY = 'ph.host';
export const PARTY_MAX = 10;

export function partyStore(kv: KV = localStorage) {
  const read = (key: string): Party | null => {
    try {
      const party = JSON.parse(kv.getItem(key) ?? 'null') as Party | null;
      // Tek seviyeli eski kayıt.
      const state = party?.state as (HostState & { difficulty?: HostState['difficulties'][number] }) | undefined;
      if (state && !state.difficulties) state.difficulties = [state.difficulty ?? 'soft'];
      return party;
    } catch {
      return null;
    }
  };

  const legacy = read(LEGACY);
  if (legacy?.state?.code) {
    kv.setItem(PREFIX + legacy.state.code, JSON.stringify({ ...legacy, updatedAt: Date.now() }));
    kv.removeItem(LEGACY);
  }

  /** En son kullanılan başta. */
  const list = (): Party[] =>
    Array.from({ length: kv.length }, (_, i) => kv.key(i))
      .filter((k): k is string => !!k?.startsWith(PREFIX))
      .map(read)
      .filter((p): p is Party => !!p?.state?.code)
      .sort((a, b) => b.updatedAt - a.updatedAt);

  const save = (party: Omit<Party, 'updatedAt'>, now = Date.now()) =>
    kv.setItem(PREFIX + party.state.code, JSON.stringify({ ...party, updatedAt: now }));
  const remove = (code: string) => kv.removeItem(PREFIX + code);

  return {
    list,
    save,
    remove,
    get: (code: string) => read(PREFIX + code),
    /** Yeni kodlu boş parti; sınır aşılırsa en eskisi silinir. */
    create(now = Date.now()): string {
      let code = roomCode();
      while (kv.getItem(PREFIX + code)) code = roomCode();
      list().slice(PARTY_MAX - 1).forEach((p) => remove(p.state.code));
      save({ hostToken: randomToken(), state: newState(code) }, now);
      return code;
    },
  };
}

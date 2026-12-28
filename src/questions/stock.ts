// localStorage'da slot başına 5'er soruluk ön yığın.
import type { KV } from '../net/local';

export const STOCK_SIZE = 5;
const KEY = 'ph.stock';

export function stockStore(kv: KV = localStorage) {
  const all = (): Record<string, string[]> => {
    try {
      return JSON.parse(kv.getItem(KEY) ?? '{}') as Record<string, string[]>;
    } catch {
      return {};
    }
  };
  const save = (s: Record<string, string[]>) => kv.setItem(KEY, JSON.stringify(s));
  return {
    size: (slot: string) => all()[slot]?.length ?? 0,
    peek: (slot: string) => all()[slot] ?? [],
    pop(slot: string): string | null {
      const s = all();
      const item = s[slot]?.shift() ?? null;
      if (item !== null) save(s);
      return item;
    },
    push(slot: string, items: string[]): void {
      const s = all();
      const list = s[slot] ?? [];
      for (const item of items) if (!list.includes(item) && list.length < STOCK_SIZE) list.push(item);
      s[slot] = list;
      save(s);
    },
    clear: () => kv.removeItem(KEY),
  };
}

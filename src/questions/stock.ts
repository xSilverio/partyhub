// localStorage'da slot başına 5'er soruluk ön yığın.
import type { KV } from '../net/local';

export const STOCK_SIZE = 5;
// Soru biçimi ya da puan düzeni değişince anahtar adı da değişir; eski yığın kullanılmaz.
const KEY = 'ph.stock4';

export interface Stocked {
  text: string;
  x: number;
  partner?: boolean;
}

export function stockStore(kv: KV = localStorage) {
  const all = (): Record<string, Stocked[]> => {
    try {
      return JSON.parse(kv.getItem(KEY) ?? '{}') as Record<string, Stocked[]>;
    } catch {
      return {};
    }
  };
  const save = (s: Record<string, Stocked[]>) => kv.setItem(KEY, JSON.stringify(s));
  return {
    size: (slot: string) => all()[slot]?.length ?? 0,
    peek: (slot: string) => all()[slot] ?? [],
    pop(slot: string): Stocked | null {
      const s = all();
      const item = s[slot]?.shift() ?? null;
      if (item !== null) save(s);
      return item;
    },
    push(slot: string, items: Stocked[]): void {
      const s = all();
      const list = s[slot] ?? [];
      for (const item of items) if (!list.some((q) => q.text === item.text) && list.length < STOCK_SIZE) list.push(item);
      s[slot] = list;
      save(s);
    },
    clear: () => kv.removeItem(KEY),
  };
}

// Tüm soru kütüphanesi tek dosyada (data/questions.base.json). TV'den dışa aktarılıp düzenlenmiş hali içe alınabilir.
import base from '../../data/questions.base.json';
import type { KV } from '../net/local';
import { DIFFICULTIES, type Difficulty, type QuestionGame, type TodKind } from '../types';
import type { KnowQuestion } from './know';

/** `x` sorunun puan çarpanı; yoksa zorluk seviyesinin çarpanı geçerlidir. */
export type Item = string | { text: string; x?: number };
type Pool = Item[] | Record<TodKind, Item[]>;

export interface Library {
  schemaVersion: string;
  locale: string;
  difficulties: string[];
  games: Record<QuestionGame, { basePoints?: number; items: Record<Difficulty, Pool> }>;
  know: KnowQuestion[];
}

const KEY = 'ph.library';
export const BASE_LIBRARY = base as unknown as Library;
const BASE = BASE_LIBRARY;
const GAMES: QuestionGame[] = ['nhie', 'truth_or_dare', 'most_likely', 'ice_breaker'];

const isItem = (v: unknown) =>
  typeof v === 'string'
    ? !!v.trim()
    : !!v && typeof (v as { text?: unknown }).text === 'string' && !!(v as { text: string }).text.trim() && ['number', 'undefined'].includes(typeof (v as { x?: unknown }).x);

function list(value: unknown, fallback: Item[], where: string): Item[] {
  if (value === undefined) return fallback;
  if (!Array.isArray(value) || !value.every(isItem)) throw new Error(`${where}: soru listesi hatalı.`);
  return value.length ? (value as Item[]) : fallback;
}

/** Dosyada olmayan ya da boş listeler hazır kütüphaneden tamamlanır; bozuk içerik reddedilir. */
export function parseLibrary(text: string): Library {
  let raw: Partial<Library>;
  try {
    raw = JSON.parse(text) as Partial<Library>;
  } catch {
    throw new Error('Dosya geçerli bir JSON değil.');
  }
  if (!raw || typeof raw !== 'object' || (!raw.games && !raw.know)) throw new Error('Dosyada "games" ya da "know" bölümü yok.');
  const games = {} as Library['games'];
  for (const g of GAMES) {
    const items = {} as Record<Difficulty, Pool>;
    for (const d of DIFFICULTIES) {
      const given = raw.games?.[g]?.items?.[d];
      const def = BASE.games[g].items[d];
      items[d] = Array.isArray(def)
        ? list(given, def, `${g}.${d}`)
        : {
            truth: list((given as Record<TodKind, unknown> | undefined)?.truth, def.truth, `${g}.${d}.truth`),
            dare: list((given as Record<TodKind, unknown> | undefined)?.dare, def.dare, `${g}.${d}.dare`),
          };
    }
    games[g] = { basePoints: BASE.games[g].basePoints, items };
  }
  const know = raw.know ?? BASE.know;
  const valid = (k: KnowQuestion) => typeof k?.q === 'string' && Array.isArray(k.options) && k.options.length === 4 && new Set(k.options).size === 4 && k.options.every((o) => typeof o === 'string');
  if (!Array.isArray(know) || !know.every(valid)) throw new Error('know: her soru "q" ve 4 farklı "options" içermeli.');
  return { ...BASE, games, know: know.length ? know : BASE.know };
}

/** Tarayıcı dışında (testler) yüklenmiş kütüphane yoktur. */
const NONE: Pick<KV, 'getItem' | 'setItem' | 'removeItem'> = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

export function libraryStore(kv: Pick<KV, 'getItem' | 'setItem' | 'removeItem'> = typeof localStorage === 'undefined' ? NONE : localStorage) {
  const get = (): Library => {
    const saved = kv.getItem(KEY);
    if (!saved) return BASE;
    try {
      return parseLibrary(saved);
    } catch {
      return BASE;
    }
  };
  return {
    get,
    custom: () => !!kv.getItem(KEY),
    /** Hatalı dosyada açıklamalı hata fırlatır ve hiçbir şeyi değiştirmez. */
    import(text: string): void {
      kv.setItem(KEY, JSON.stringify(parseLibrary(text)));
    },
    export: () => JSON.stringify(get(), null, 1),
    reset: () => kv.removeItem(KEY),
  };
}

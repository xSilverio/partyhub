// Soru kütüphanesi (data/questions.base.json). TV'den dışa aktarılıp düzenlenmiş hali içe alınabilir.
//
// Dosya biçimi: oyun -> seviye -> { "puan çarpanı": [sorular] }
//   "nhie": { "soft": { "0.8": ["Ben hiç ..."], "1.2": ["..."] } }
// truth_or_dare'de seviyenin altında ayrıca "truth" ve "dare" vardır.
// "@" ile başlayan görev başka bir oyuncuyu içerir: GM o kişiyi seçer.
// "charades" tek bir film listesidir: "charades": ["Titanik", ...]
// "know" satırları: "soru|seçenek 1|seçenek 2|seçenek 3|seçenek 4"
import base from '../../data/questions.base.json';
import type { KV } from '../net/local';
import { MULTIPLIERS, snap } from '../score';
import { DIFFICULTIES, type Difficulty, type QuestionGame, type TodKind } from '../types';
import type { KnowQuestion } from './know';

export interface Entry {
  text: string;
  x: number;
  partner?: boolean;
}

export interface Library {
  /** Cesaret dışındaki her şey "truth" altındadır. */
  pools: Record<QuestionGame, Record<Difficulty, Record<TodKind, Entry[]>>>;
  know: KnowQuestion[];
  /** "Kim Yazdı?" soruları: herkes kendi cevabını yazar. */
  whoWrote: Record<Difficulty, string[]>;
  /** Tabu kartı: "kelime|yasak 1|…|yasak 5". */
  taboo: Record<Difficulty, string[]>;
  /** Sessiz Sinema: yalnızca film adları, seviyesiz (her seviyede aynı liste). */
  charades: Record<Difficulty, string[]>;
  /** Aynı Dalga kategorileri. */
  wave: Record<Difficulty, string[]>;
}

const LISTS = { whoWrote: 'who_wrote', taboo: 'taboo', charades: 'charades', wave: 'wave' } as const;
export type ListName = keyof typeof LISTS;

const KEY = 'ph.library';
const GAMES: QuestionGame[] = ['nhie', 'most_likely', 'ice_breaker', 'truth_or_dare'];

type Node = Record<string, unknown>;
const node = (v: unknown): Node | undefined => (v && typeof v === 'object' ? (v as Node) : undefined);

/** Gruplu biçimi (ya da eski sürümün düz listesini) soru listesine açar. */
function entries(value: unknown, level: Difficulty, where: string): Entry[] {
  const fail = () => new Error(`${where}: soru listesi hatalı.`);
  const entry = (text: unknown, x: unknown): Entry => {
    if (typeof text !== 'string' || !text.trim() || !Number.isFinite(x)) throw fail();
    const partner = text.trim().startsWith('@');
    const clean = text.trim().replace(/^@\s*/, '');
    if (!clean) throw fail();
    return { text: clean, x: snap(x as number), ...(partner ? { partner } : {}) };
  };
  if (value === undefined) return [];
  if (Array.isArray(value)) return value.map((i) => (typeof i === 'string' ? entry(i, MULTIPLIERS[level]) : entry(node(i)?.text, node(i)?.x ?? MULTIPLIERS[level])));
  if (!node(value)) throw fail();
  return Object.entries(value as Node).flatMap(([x, list]) => {
    if (!Array.isArray(list)) throw fail();
    return list.map((text) => entry(text, Number(x)));
  });
}

function knowQuestion(line: unknown): KnowQuestion {
  const [q, ...options] = typeof line === 'string' ? line.split('|') : [node(line)?.q, ...((node(line)?.options as unknown[] | undefined) ?? [])];
  if (typeof q !== 'string' || !q || options.length !== 4 || new Set(options).size !== 4 || !options.every((o) => typeof o === 'string' && o))
    throw new Error('know: her satır "soru|4 farklı seçenek" biçiminde olmalı.');
  return { q, options: options as string[] };
}

/** Dosyada olmayan ya da boş listeler `fallback`ten tamamlanır; bozuk içerik reddedilir. */
function read(raw: unknown, fallback?: Library): Library {
  const root = node(raw) ?? {};
  const old = node(root.games);
  if (!old && !root.know && !Object.values(LISTS).some((k) => root[k]) && !GAMES.some((g) => root[g])) throw new Error('Dosyada tanınan bir soru bölümü yok.');
  const pools = {} as Library['pools'];
  for (const g of GAMES) {
    pools[g] = {} as Record<Difficulty, Record<TodKind, Entry[]>>;
    for (const d of DIFFICULTIES) {
      const level = old ? node(node(old[g])?.items)?.[d] : node(root[g])?.[d];
      const list = (kind: TodKind, value: unknown) => {
        const found = entries(value, d, `${g}.${d}`);
        return found.length ? found : (fallback?.pools[g][d][kind] ?? []);
      };
      pools[g][d] =
        g === 'truth_or_dare' ? { truth: list('truth', node(level)?.truth), dare: list('dare', node(level)?.dare) } : { truth: list('truth', level), dare: [] };
    }
  }
  const know = Array.isArray(root.know) ? root.know.map(knowQuestion) : [];
  const lists = {} as Pick<Library, ListName>;
  for (const [name, key] of Object.entries(LISTS) as [ListName, string][]) {
    lists[name] = {} as Record<Difficulty, string[]>;
    for (const d of DIFFICULTIES) {
      // Eski seviyeli Sessiz Sinema listeleri yok sayılır.
      const list = (name === 'charades' ? (Array.isArray(root[key]) ? root[key] : []) : node(root[key])?.[d]) ?? [];
      const valid = (t: unknown) => typeof t === 'string' && !!t.trim() && (name !== 'taboo' || t.split('|').length > 1);
      if (!Array.isArray(list) || !list.every(valid)) throw new Error(`${key}.${d}: liste hatalı.`);
      lists[name][d] = list.length ? (list as string[]).map((t) => t.trim()) : (fallback?.[name][d] ?? []);
    }
  }
  return { pools, know: know.length ? know : (fallback?.know ?? []), ...lists };
}

export const BASE_LIBRARY = read(base);

export function parseLibrary(text: string): Library {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('Dosya geçerli bir JSON değil.');
  }
  return read(raw, BASE_LIBRARY);
}

/** Dosya biçimine geri çevirir. */
export function serializeLibrary({ pools, know, ...lists }: Library): string {
  const group = (list: Entry[]) => {
    const out: Record<string, string[]> = {};
    for (const { text, x, partner } of list) (out[x] ??= []).push(partner ? `@${text}` : text);
    return out;
  };
  const file: Node = { schemaVersion: '2.0.0' };
  for (const g of GAMES)
    file[g] = Object.fromEntries(DIFFICULTIES.map((d) => [d, g === 'truth_or_dare' ? { truth: group(pools[g][d].truth), dare: group(pools[g][d].dare) } : group(pools[g][d].truth)]));
  for (const [name, key] of Object.entries(LISTS) as [ListName, string][]) file[key] = name === 'charades' ? lists[name][DIFFICULTIES[0]] : lists[name];
  file.know = know.map((k) => [k.q, ...k.options].join('|'));
  return JSON.stringify(file, null, 1);
}

type Store = Pick<KV, 'getItem' | 'setItem' | 'removeItem'>;
/** Tarayıcı dışında (testler) yüklenmiş kütüphane yoktur. */
const NONE: Store = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

export function libraryStore(kv: Store = typeof localStorage === 'undefined' ? NONE : localStorage) {
  // Yüklenen dosya her soruda yeniden ayrıştırılmasın.
  let cache: { text: string; library: Library } | null = null;
  const get = (): Library => {
    const text = kv.getItem(KEY);
    if (!text) return BASE_LIBRARY;
    if (cache?.text !== text) {
      try {
        cache = { text, library: parseLibrary(text) };
      } catch {
        return BASE_LIBRARY;
      }
    }
    return cache.library;
  };
  return {
    get,
    custom: () => !!kv.getItem(KEY),
    /** Hatalı dosyada açıklamalı hata fırlatır ve hiçbir şeyi değiştirmez. */
    import(text: string): void {
      kv.setItem(KEY, serializeLibrary(parseLibrary(text)));
    },
    export: () => serializeLibrary(get()),
    reset: () => kv.removeItem(KEY),
  };
}

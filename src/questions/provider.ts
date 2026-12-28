// Öncelik: Stok (5'er) -> AI -> JSON RNG.
import base from '../../data/questions.base.json';
import { DIFFICULTY_NAMES, type Difficulty, type Question, type QuestionGame, type TodKind } from '../types';
import { pickFresh, type Rng } from './rng';
import { STOCK_SIZE, stockStore } from './stock';

export type Generator = (prompt: string, count: number) => Promise<string[]>;

type Pool = string[] | Record<TodKind, string[]>;
const BANK = base.games as unknown as Record<QuestionGame, { items: Record<Difficulty, Pool> }>;

export function jsonPool(game: QuestionGame, difficulty: Difficulty, kind: TodKind = 'truth'): string[] {
  const items = BANK[game].items[difficulty];
  return Array.isArray(items) ? items : items[kind];
}

export function promptFor(game: QuestionGame, difficulty: Difficulty, kind: TodKind, count: number): string {
  const what = {
    nhie: '"Ben hiç ..." ile başlayan, olumsuz biten ifade',
    most_likely: '"En çok kim ...?" sorusu',
    ice_breaker: 'tanışma/sohbet açma sorusu',
    truth_or_dare: kind === 'truth' ? 'Doğruluk sorusu' : 'evde güvenle yapılabilecek Cesaret görevi',
  }[game];
  return (
    `Yetişkin arkadaş grubu için Türkçe parti oyunu içeriği üret: ${count} adet ${what}. ` +
    `Zorluk: ${DIFFICULTY_NAMES[difficulty]}. Açık cinsel içerik, tehlikeli eylem, yasa dışı iş ve nefret söylemi olmasın. ` +
    `Yalnızca JSON string dizisi döndür.`
  );
}

export function questionProvider(opts: {
  stock?: ReturnType<typeof stockStore>;
  /** null dönerse AI kapalı (anahtar yok). */
  ai?: () => Generator | null;
  rng?: Rng;
}) {
  const stock = opts.stock ?? stockStore();
  const used = new Set<string>();
  const filling = new Map<string, Promise<void>>();
  const slotOf = (g: QuestionGame, d: Difficulty, k: TodKind) => (g === 'truth_or_dare' ? `${g}:${d}:${k}` : `${g}:${d}`);

  async function fromAi(game: QuestionGame, difficulty: Difficulty, kind: TodKind): Promise<string[]> {
    const gen = opts.ai?.();
    if (!gen) return [];
    try {
      const items = await gen(promptFor(game, difficulty, kind, STOCK_SIZE), STOCK_SIZE);
      return items.filter((x) => !used.has(x));
    } catch (e) {
      console.warn('[ai]', e);
      return [];
    }
  }

  /** Slotu 5'e tamamlar: önce AI, eksik kalırsa JSON. */
  function prestack(game: QuestionGame, difficulty: Difficulty, kind: TodKind = 'truth'): Promise<void> {
    const slot = slotOf(game, difficulty, kind);
    let job = filling.get(slot);
    if (!job) {
      job = (async () => {
        if (stock.size(slot) >= STOCK_SIZE) return;
        stock.push(slot, await fromAi(game, difficulty, kind));
        const taken = new Set([...used, ...stock.peek(slot)]);
        const pool = jsonPool(game, difficulty, kind);
        while (stock.size(slot) < STOCK_SIZE) {
          const q = pickFresh(pool, taken, opts.rng);
          if (q === null || stock.peek(slot).includes(q)) break;
          taken.add(q);
          stock.push(slot, [q]);
        }
      })().finally(() => filling.delete(slot));
      filling.set(slot, job);
    }
    return job;
  }

  async function next(game: QuestionGame, difficulty: Difficulty, kind: TodKind = 'truth'): Promise<Question> {
    const slot = slotOf(game, difficulty, kind);
    let text = stock.pop(slot);
    let source: Question['source'] = 'stock';
    if (text === null) {
      const [first, ...rest] = await fromAi(game, difficulty, kind);
      if (first) {
        text = first;
        source = 'ai';
        stock.push(slot, rest);
      } else {
        text = pickFresh(jsonPool(game, difficulty, kind), used, opts.rng) ?? 'Soru bulunamadı.';
        source = 'json';
      }
    }
    used.add(text);
    if (stock.size(slot) === 0) void prestack(game, difficulty, kind);
    return { text, source };
  }

  return { next, prestack };
}

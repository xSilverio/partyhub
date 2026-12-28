// Öncelik: Stok (5'er) -> AI -> JSON RNG.
import { MULTIPLIERS } from '../score';
import { DIFFICULTY_NAMES, type Difficulty, type Question, type QuestionGame, type TodKind } from '../types';
import { libraryStore } from './library';
import { pickFresh, type Rng } from './rng';
import { STOCK_SIZE, stockStore, type Stocked } from './stock';

export type Generator = (prompt: string, count: number) => Promise<Stocked[]>;

export const LEVEL_GUIDE: Record<Difficulty, string> = {
  soft: 'gündelik ve komik; kimse utanmaz',
  medium: 'küçük itiraflar, hafif utandıran alışkanlıklar',
  bold: 'gruptakiler hakkında fikirler, ilişkiler',
  extreme: 'flört, ayrılık, derin itiraflar',
};
/** Ekstrem isteklerinin bu oranında tek bir cinsellik temalı soruya izin verilir (yaklaşık 17 soruda 1). */
export const SPICY_CHANCE = 0.3;

export function jsonPool(game: QuestionGame, difficulty: Difficulty, kind: TodKind = 'truth', library = libraryStore()): Stocked[] {
  return library.get().pools[game][difficulty][kind];
}

export function promptFor(game: QuestionGame, difficulty: Difficulty, kind: TodKind, count: number, spicy = false): string {
  const what = {
    nhie: '"Ben hiç ..." ile başlayan, olumsuz biten ifade',
    most_likely: '"En çok kim ...?" sorusu',
    ice_breaker: 'tanışma/sohbet açma sorusu',
    truth_or_dare: kind === 'truth' ? 'Doğruluk sorusu' : 'evde güvenle yapılabilecek Cesaret görevi',
  }[game];
  // Cinsellik teması yalnızca Ekstrem sorularında; görevlerde ve tanışma sorularında hiç yok.
  const sexual =
    spicy && difficulty === 'extreme' && game !== 'ice_breaker' && kind === 'truth'
      ? `Listedeki yalnızca 1 tanesi yetişkinlere uygun, cinsellik temalı olsun (açık ya da grafik anlatım olmadan); diğerleri cinsellik içermesin.`
      : 'Cinsel içerik olmasın.';
  return (
    `Yetişkin arkadaş grubu için Türkçe parti oyunu içeriği üret: ${count} adet ${what}. ` +
    `Zorluk: ${DIFFICULTY_NAMES[difficulty]} (${LEVEL_GUIDE[difficulty]}). ` +
    `${sexual} Tehlikeli eylem, yasa dışı iş ve nefret söylemi olmasın. ` +
    `Her biri için 0.8 ile 3 arasında bir puan çarpanı "x" belirle: itirafı ya da yapması ne kadar zorsa o kadar yüksek ` +
    `(çok kolay 0.8, kolay 1, orta 1.5, zor 2, çok zor 3). ` +
    `Yalnızca [{"text":"...","x":1.5}] biçiminde bir JSON dizisi döndür.`
  );
}

export function questionProvider(opts: {
  stock?: ReturnType<typeof stockStore>;
  /** null dönerse AI kapalı (anahtar yok). */
  ai?: () => Generator | null;
  rng?: Rng;
  library?: ReturnType<typeof libraryStore>;
}) {
  const stock = opts.stock ?? stockStore();
  const library = opts.library ?? libraryStore();
  const rng = opts.rng ?? Math.random;
  const used = new Set<string>();
  const filling = new Map<string, Promise<void>>();
  const slotOf = (g: QuestionGame, d: Difficulty, k: TodKind) => (g === 'truth_or_dare' ? `${g}:${d}:${k}` : `${g}:${d}`);

  async function fromAi(game: QuestionGame, difficulty: Difficulty, kind: TodKind): Promise<Stocked[]> {
    const gen = opts.ai?.();
    if (!gen) return [];
    try {
      const items = await gen(promptFor(game, difficulty, kind, STOCK_SIZE, rng() < SPICY_CHANCE), STOCK_SIZE);
      return items.filter((q) => !used.has(q.text));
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
        const queued = () => stock.peek(slot).map((q) => q.text);
        const taken = new Set([...used, ...queued()]);
        const pool = jsonPool(game, difficulty, kind, library);
        while (stock.size(slot) < STOCK_SIZE) {
          const q = pickFresh(pool, taken, rng);
          if (!q || queued().includes(q.text)) break;
          taken.add(q.text);
          stock.push(slot, [q]);
        }
      })().finally(() => filling.delete(slot));
      filling.set(slot, job);
    }
    return job;
  }

  async function next(game: QuestionGame, difficulty: Difficulty, kind: TodKind = 'truth'): Promise<Question> {
    const slot = slotOf(game, difficulty, kind);
    let q = stock.pop(slot);
    let source: Question['source'] = 'stock';
    if (q === null) {
      const [first, ...rest] = await fromAi(game, difficulty, kind);
      if (first) {
        q = first;
        source = 'ai';
        stock.push(slot, rest);
      } else {
        q = pickFresh(jsonPool(game, difficulty, kind, library), used, rng) ?? { text: 'Soru bulunamadı.', x: MULTIPLIERS[difficulty] };
        source = 'json';
      }
    }
    used.add(q.text);
    if (stock.size(slot) === 0) void prestack(game, difficulty, kind);
    return { text: q.text, x: q.x, source };
  }

  return { next, prestack };
}

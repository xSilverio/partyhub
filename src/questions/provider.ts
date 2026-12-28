// Öncelik: Stok (5'er) -> AI -> JSON RNG.
import { LEVEL_TIERS, MULTIPLIERS, snap } from '../score';
import { DIFFICULTY_NAMES, type Difficulty, type Question, type QuestionGame, type TodKind } from '../types';
import { libraryStore } from './library';
import { pickFresh, type Rng } from './rng';
import { STOCK_SIZE, stockStore, type Stocked } from './stock';

export type Generator = (prompt: string, count: number) => Promise<Stocked[]>;

export const LEVEL_GUIDE: Record<Difficulty, string> = {
  soft: 'genel ve rahat; kimse utanmaz',
  medium: 'hafif zorlayıcı; genel ve hafif kişisel: küçük yalanlar, itiraflar, alışkanlıklar',
  bold: 'kişisel ve utandırıcı: ilişkiler, eski sevgililer, gruptakiler hakkında fikirler',
  extreme: 'çok kişisel; yer yer açıkça cinsellik',
};
const SCORE_GUIDE: Record<Difficulty, string> = {
  soft: 'çok basit ve genel olana 0.8, normal genel olana 1',
  medium: 'hepsine 1.2',
  bold: 'hepsine 1.6',
  extreme: 'hepsine 2',
};

export function jsonPool(game: QuestionGame, difficulty: Difficulty, kind: TodKind = 'truth', library = libraryStore()): Stocked[] {
  return library.get().pools[game][difficulty][kind];
}

export function promptFor(game: QuestionGame, difficulty: Difficulty, kind: TodKind, count: number): string {
  const what = {
    nhie: '"Ben hiç ..." ile başlayan, olumsuz biten ifade',
    most_likely: '"En çok kim ...?" sorusu',
    ice_breaker: 'tanışma/sohbet açma sorusu',
    truth_or_dare: kind === 'truth' ? 'Doğruluk sorusu' : 'evde güvenle yapılabilecek Cesaret görevi',
  }[game];
  const sexual =
    difficulty !== 'extreme'
      ? 'Cinsel içerik olmasın.'
      : 'Bazıları (5 üründen 1-2 tanesi) açıkça cinsellik konulu olabilir; pornografik ayrıntı olmasın, herkes yetişkin ve her şey rızaya bağlı.' +
        (kind === 'dare' ? ' Görevlerde soyunma ya da istemeyen birine dokunma olmasın; cinsel temalı görevin sonuna "(istemezsen pas)" ekle.' : '');
  const partner =
    kind === 'dare' && game === 'truth_or_dare'
      ? 'Görev başka bir oyuncuyu da içeriyorsa metni "@" ile başlat ve o kişiye "seçilen kişi" de. '
      : '';
  return (
    `Yetişkin arkadaş grubu için Türkçe parti oyunu içeriği üret: ${count} adet ${what}. ` +
    `Zorluk: ${DIFFICULTY_NAMES[difficulty]} (${LEVEL_GUIDE[difficulty]}). Bu düzeyden daha basit soru yazma. ` +
    `${sexual} Tehlikeli eylem, yasa dışı iş ve nefret söylemi olmasın. ${partner}` +
    `Her biri için puan çarpanı "x" yaz: ${SCORE_GUIDE[difficulty]}. ` +
    `Yalnızca [{"text":"...","x":${LEVEL_TIERS[difficulty].at(-1)}}] biçiminde bir JSON dizisi döndür.`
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
      const items = await gen(promptFor(game, difficulty, kind, STOCK_SIZE), STOCK_SIZE);
      // Çarpan, istenen seviyenin kademelerinde tutulur.
      return items.filter((q) => !used.has(q.text)).map((q) => ({ ...q, x: snap(q.x, LEVEL_TIERS[difficulty]) }));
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
    return { text: q.text, x: q.x, source, ...(q.partner ? { partner: true } : {}) };
  }

  return { next, prestack };
}

// TV oyun akışı: hamleler yalnızca herkese açık görünümden çıkar.
import { describe, expect, it } from 'vitest';
import { FLOW_MAX, FOCUS_MS, listNames, movesBetween, pushMoves, splitFocus, type Move } from '../src/ui/flow-moves';
import { party } from './engine';

const NAMES = ['Ada', 'Bora', 'Can', 'Derya'];
const texts = (moves: Move[]) => moves.map((m) => `${m.text}${m.note ? ` [${m.note}]` : ''}`);

async function playing(game: string) {
  const p = party(NAMES);
  await p.ready;
  let last = p.views().pub;
  /** Komutları gönderir, aradaki hamleleri döndürür. */
  const step = async (run: () => Promise<unknown>) => {
    await run();
    const next = p.views().pub;
    const moves = movesBetween(last, next, 0);
    last = next;
    return texts(moves);
  };
  const started = await step(() => p.send('Ada', 'start_game', game));
  return { p, step, started };
}

describe('oyun akışı', () => {
  it('cevaplar, sonuç ve puan sırayla düşer', async () => {
    const { p, step, started } = await playing('nhie');
    expect(started).toEqual(['Ben Hiç başladı']);
    expect(await step(() => p.send('Ada', 'act', 'yes'))).toEqual(['Ada cevapladı [1/4]']);
    const end = await step(async () => {
      for (const n of NAMES.slice(1)) await p.send(n, 'act', 'no');
    });
    expect(end).toEqual(['Yapanlar: Ada', 'Ada [+10]']);
  });

  it('gece seçimleri ve roller akışa sızmaz', async () => {
    const { p, step } = await playing('vampire');
    await step(() => p.send('Ada', 'next'));
    expect(p.views().pub.game!.phase).toBe('night');
    const moves = await step(async () => {
      for (const n of NAMES) await p.send(n, 'act', n === 'Ada' ? 'Bora' : 'Ada');
    });
    expect(moves).toEqual([]);
  });

  it('Kim Yazdı tahmininde kimin sustuğu görünmez', async () => {
    const { p, step } = await playing('whowrote');
    await step(async () => {
      for (const n of NAMES) await p.send(n, 'act', `cevap ${n}`);
    });
    expect(p.views().pub.game!.phase).toBe('guess');
    const guesser = NAMES.find((n) => p.views().privates[n]!.game!.action)!;
    const other = NAMES.find((n) => n !== guesser)!;
    expect(await step(() => p.send(guesser, 'act', other))).toEqual([]);
  });

  it('düello sonucu akışa düşer', async () => {
    const { p, step } = await playing('nhie');
    await step(async () => {
      await p.send('Ada', 'duel_challenge', 'Bora');
      await p.send('Bora', 'duel_respond', 'accept');
    });
    expect(await step(() => p.send('Ada', 'duel_pick', 'rock'))).toEqual([]);
    expect(await step(() => p.send('Bora', 'duel_pick', 'scissors'))).toEqual(['Ada düelloyu kazandı [Ada 🪨 – ✂️ Bora]']);
  });
});

describe('akış listesi', () => {
  const move = (id: string, at: number, big = false): Move => ({ id, icon: '', text: id, at, big });

  it('önemli hamle bir süre büyük kalır, sonra en yenisi öne geçer', () => {
    const feed = pushMoves(pushMoves([], [move('puan', 0, true)]), [move('cevap', 100)]);
    expect(splitFocus(feed, 200).focus!.id).toBe('puan');
    expect(splitFocus(feed, FOCUS_MS + 1).focus!.id).toBe('cevap');
  });

  it('aynı hamle yenilenir, liste uzamaz', () => {
    expect(pushMoves([move('a', 0)], [move('a', 5)])).toHaveLength(1);
    expect(pushMoves([], Array.from({ length: 12 }, (_, i) => move(String(i), i)))).toHaveLength(FLOW_MAX);
  });

  it('uzun isim listesi kısalır', () => {
    expect(listNames(['A', 'B', 'C', 'D'])).toBe('A, B, C, D');
    expect(listNames(['A', 'B', 'C', 'D', 'E'])).toBe('A, B, C ve 2 kişi');
  });
});

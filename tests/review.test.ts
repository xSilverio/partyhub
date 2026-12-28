// İnceleme sırasında bulunan hataların regresyon testleri.
import { describe, expect, it } from 'vitest';
import { DURATIONS, type VampireData } from '../src/engine/games/vampire';
import { sessionStore } from '../src/net/session';
import { MAX_PLAYERS } from '../src/types';
import { party } from './engine';
import { memoryKV } from './helpers';

describe('oturum', () => {
  it('yanlış oda kodu denemek eski odanın tokenını kaybettirmez', () => {
    const s = sessionStore(memoryKV());
    const a = s.join('ABCD', 'Ali');
    s.join('YANL', 'Ali');
    expect(s.join('ABCD', 'Ali').sessionToken).toBe(a.sessionToken);
  });
});

describe('kötü niyetli komutlar', () => {
  it('1v1 geçersiz seçimle kazanılamaz', async () => {
    const p = party(['a', 'b']);
    await p.ready;
    await p.send('a', 'duel_challenge', 'b');
    await p.send('b', 'duel_respond', 'accept');
    await p.send('a', 'duel_pick', 'rock');
    await p.send('b', 'duel_pick', 'constructor');
    expect(p.state.duels[0]!.status).toBe('picking');
    expect(p.state.players.b!.score).toBe(0);
  });
  it('bilinmeyen oyun adı durumu kilitlemez', async () => {
    const p = party(['a', 'b']);
    await p.ready;
    await p.send('a', 'start_game', 'toString');
    expect(p.state.game).toBeNull();
  });
  it('oyuncu sınırı ve benzersiz ad', async () => {
    const p = party(['Ali', 'x']);
    await p.ready;
    await p.send('y', 'join', 'ali');
    expect(p.state.players.y!.name).toBe('ali 2');
    for (let i = 0; i < 30; i++) await p.send(`z${i}`, 'join', `z${i}`);
    expect(Object.values(p.state.players).filter((x) => x.status === 'active')).toHaveLength(MAX_PLAYERS);
  });
});

describe('vampir: oylama sırasında ayrılan', () => {
  async function toVote() {
    const p = party(['a', 'b', 'c', 'd', 'e', 'f']);
    await p.ready;
    await p.send('a', 'start_game', 'vampire');
    const d = () => p.state.game!.data as VampireData;
    // Sabit roller: a vampir, b/c/d/e/f köylü.
    d().roles = { a: 'vampire', b: 'villager', c: 'villager', d: 'villager', e: 'villager', f: 'villager' };
    for (const ms of [DURATIONS.roles, DURATIONS.night, DURATIONS.dawn, DURATIONS.day]) await p.advance(ms);
    expect(d().phase).toBe('vote');
    return { p, d };
  }
  it('ayrılana verilen oylar düşer', async () => {
    const { p, d } = await toVote();
    await p.send('a', 'act', 'b');
    await p.send('c', 'act', 'b');
    await p.send('d', 'act', 'a');
    await p.send('b', 'leave');
    expect(d().picks).toEqual({ d: 'a' });
    await p.advance(DURATIONS.vote);
    expect(d().candidate).toBe('a');
  });
  it('son oy vermeyen ayrılınca oylama sonuçlanır', async () => {
    const { p, d } = await toVote();
    for (const id of ['a', 'b', 'c', 'd', 'e']) await p.send(id, 'act', id === 'b' ? 'c' : 'b');
    await p.send('f', 'leave');
    expect(d().phase).toBe('verdict');
  });
});

describe('en çok kim', () => {
  it('çoğunluk yoksa puan yok', async () => {
    const p = party(['a', 'b', 'c']);
    await p.ready;
    await p.send('a', 'start_game', 'most_likely');
    await p.send('a', 'act', 'b');
    await p.send('b', 'act', 'c');
    await p.send('c', 'act', 'a');
    expect(Object.values(p.state.players).map((x) => x.score)).toEqual([0, 0, 0]);
  });
});

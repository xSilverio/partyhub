import { describe, expect, it } from 'vitest';
import { party } from './engine';

describe('ikili Ice Breaker', () => {
  async function four() {
    const p = party(['a', 'b', 'c', 'd']);
    await p.ready;
    await p.send('b', 'ice_start', 'c'); // GM olmayan da açar
    await p.send('a', 'ice_start', 'd');
    await p.send('c', 'ice_respond', 'accept');
    await p.send('d', 'ice_respond', 'accept');
    return p;
  }

  it('aynı anda birden çok ikili; soru yalnız o ikiliye görünür, puan yok', async () => {
    const p = await four();
    const v = p.views();
    expect(v.pub.ices.map((s) => [s.a, s.b])).toEqual([['b', 'c'], ['a', 'd']]);
    expect(v.privates.b!.ice!.question).toBe(v.privates.c!.ice!.question);
    expect(v.privates.b!.ice!.question).not.toBe(v.privates.a!.ice!.question);
    expect(JSON.stringify(v.pub)).not.toContain(v.privates.b!.ice!.question);
    expect(p.state.timeline.map((e) => e.text).join()).not.toContain(v.privates.b!.ice!.question);
    expect(Object.values(p.state.players).every((x) => x.score === 0)).toBe(true);
    expect(p.state.game).toBeNull();
  });

  it('istek kabul edilmeden başlamaz; yalnız davet edilen kabul eder, ret ve süre aşımı siler', async () => {
    const p = party(['a', 'b', 'c']);
    await p.ready;
    await p.send('b', 'ice_start', 'c');
    await p.send('b', 'ice_respond', 'accept');
    await p.send('a', 'ice_respond', 'accept');
    let v = p.views();
    expect(v.pub.ices).toMatchObject([{ pending: true }]);
    expect(v.privates.c!.ice).toBeUndefined();
    expect(v.privates.c!.iceInvite!.action!.options.map((o) => o.value)).toEqual(['decline', 'accept']);
    expect(v.privates.b!.iceInvite!.action!.options.map((o) => o.value)).toEqual(['decline']);
    await p.send('c', 'ice_respond', 'decline');
    expect(p.state.ices).toEqual([]);
    await p.send('b', 'ice_start', 'c');
    await p.advance(61000);
    expect(p.state.ices).toEqual([]);
  });

  it('meşgul oyuncuya ikinci oturum açılmaz', async () => {
    const p = await four();
    await p.send('a', 'ice_start', 'b');
    await p.send('a', 'ice_start', 'a');
    expect(p.state.ices).toHaveLength(2);
  });

  it('aynı tura iki basış tek soru atlatır; bitirme ve ayrılma oturumu kapatır', async () => {
    const p = await four();
    const first = p.views().privates.b!.ice!.question;
    await p.send('b', 'ice_next', '1');
    await p.send('c', 'ice_next', '1');
    expect(p.views().privates.c!.ice).toMatchObject({ round: 2 });
    expect(p.views().privates.c!.ice!.question).not.toBe(first);
    await p.send('c', 'ice_end');
    await p.send('d', 'leave');
    expect(p.state.ices).toEqual([]);
  });

  it('grup oyunu sürerken de açılır; final kapatır', async () => {
    const p = party(['a', 'b', 'c']);
    await p.ready;
    await p.send('a', 'start_game', 'nhie');
    await p.send('b', 'ice_start', 'c');
    await p.send('c', 'ice_respond', 'accept');
    expect(p.state.ices).toHaveLength(1);
    await p.send('a', 'end_game');
    await p.send('a', 'final_start');
    expect(p.state.ices).toEqual([]);
  });
});

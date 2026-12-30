import { describe, expect, it } from 'vitest';
import { join, splitter } from '../src/net/split';

const start = () => {
  let n = 0;
  const s = splitter(() => `b${++n}`);
  let base: string | null = null;
  let text = '';
  return {
    s,
    push(view: object) {
      const u = s.next(view);
      if (u?.base) base = u.base;
      if (u) text = u.text;
      return u;
    },
    read: () => join(text, base),
  };
};
const view = (at: number, more: object = {}) => ({ at, players: 'x'.repeat(300), game: null as unknown, queue: [1, 2], ...more });

describe('ortak görünümün parçalı gönderimi', () => {
  it('her adımda aynı görünüm kurulur, yalnızca değişen gider', () => {
    const t = start();
    expect(t.push(view(1))!.base).toBeTruthy();
    expect(t.read()).toEqual(view(1));
    const u = t.push(view(2, { game: { phase: 'vote' } }))!;
    expect(u.base).toBeUndefined();
    expect(u.text.length).toBeLessThan(80);
    expect(t.read()).toEqual(view(2, { game: { phase: 'vote' } }));
    t.push(view(3)); // tabandaki değere dönüş
    expect(t.read()).toEqual(view(3));
  });

  it('yalnızca saat değiştiyse gönderilmez', () => {
    const t = start();
    t.push(view(1));
    expect(t.push(view(2))).toBeNull();
  });

  it('boşa giden veri birikince taban yenilenir', () => {
    const t = start();
    t.push(view(0));
    const players = 'y'.repeat(300);
    const bases = Array.from({ length: 12 }, (_, i) => !!t.push(view(i + 1, { players, game: i }))!.base);
    expect(bases.filter(Boolean)).toHaveLength(1);
    expect(t.push(view(20, { players, game: 'son' }))!.text.length).toBeLessThan(60);
    expect(t.read()).toEqual(view(20, { players, game: 'son' }));
  });

  it('alan kaybolursa ya da yazma başarısızsa tam görünüm gider; eski biçim de okunur', () => {
    const t = start();
    t.push(view(1, { extra: 1 }));
    expect(t.push(view(2))!.base).toBeTruthy();
    expect(t.read()).toEqual(view(2));
    t.s.reset();
    expect(t.push(view(3))!.base).toBeTruthy();
    expect(join('{"code":"ABCD"}', null)).toEqual({ code: 'ABCD' });
  });

  it('taban henüz gelmediyse görünüm kurulmaz', () => {
    const t = start();
    const u = t.push(view(1))!;
    expect(join(u.text, null)).toBeUndefined();
    expect(join(u.text, '{"id":"eski","view":{}}')).toBeUndefined();
  });
});

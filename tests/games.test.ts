import { describe, expect, it } from 'vitest';
import { party } from './engine';

describe('lobi', () => {
  it('ilk katılan GM; ayrılınca devreder; rejoin skoru korur', async () => {
    const p = party(['a', 'b', 'c']);
    await p.ready;
    expect(p.state.gmId).toBe('a');
    p.state.players.b!.score = 40;
    await p.send('b', 'join', 'b');
    expect(p.state.players.b!.score).toBe(40);
    await p.send('a', 'leave');
    expect(p.state.gmId).toBe('b');
    await p.send('c', 'kick', 'b');
    expect(p.state.players.b!.status).toBe('active');
    await p.send('b', 'kick', 'c');
    expect(p.views().privates.c!.status).toBe('kicked');
  });
});

describe('oyunlar', () => {
  it('grup oyunlarını yalnız GM başlatır', async () => {
    const p = party(['a', 'b']);
    await p.ready;
    await p.send('b', 'start_game', 'nhie');
    expect(p.state.game).toBeNull();
    await p.send('b', 'start_game', 'ice_breaker');
    expect(p.state.game).toBeNull();
  });

  it('nhie cevapları açılıştan önce gizli; yaptım puan alır; özet üretir', async () => {
    const p = party(['a', 'b']);
    await p.ready;
    await p.send('a', 'start_game', 'nhie');
    await p.send('a', 'act', 'yes');
    let v = p.views();
    expect(v.pub.game!.reveal).toBeUndefined();
    expect(v.pub.game!.progress).toEqual({ done: 1, total: 2 });
    expect(v.privates.a!.game!.action!.selected).toBe('yes');
    expect(v.privates.b!.game!.action!.selected).toBeUndefined();
    await p.send('b', 'act', 'no');
    v = p.views();
    expect(v.pub.game!.phase).toBe('reveal');
    expect(p.state.players.a!.score).toBe(10);
    await p.send('a', 'end_game');
    expect(p.state.summary!.rows[0]).toEqual({ id: 'a', name: 'a', points: 10 });
  });

  it('doğruluk/cesaret: yalnız sıradaki oynar, pas puan düşürmez, sıra döner', async () => {
    const p = party(['a', 'b']);
    await p.ready;
    await p.send('a', 'start_game', 'truth_or_dare');
    await p.send('b', 'act', 'dare');
    expect(p.views().pub.game!.phase).toBe('choose');
    await p.send('a', 'act', 'dare');
    await p.send('a', 'act', 'pass');
    expect(p.state.players.a!.score).toBe(0);
    await p.send('a', 'next');
    expect(p.views().pub.game!.activeId).toBe('b');
    await p.send('b', 'act', 'truth');
    await p.send('b', 'act', 'done');
    expect(p.state.players.b!.score).toBe(15);
  });

  it('en çok kim: çoğunluğa oy veren puan alır', async () => {
    const p = party(['a', 'b', 'c']);
    await p.ready;
    await p.send('a', 'toggle_difficulty', 'bold');
    await p.send('a', 'toggle_difficulty', 'soft');
    await p.send('a', 'start_game', 'most_likely');
    await p.send('a', 'act', 'c');
    await p.send('b', 'act', 'c');
    await p.send('c', 'act', 'a');
    expect(p.views().pub.game!.reveal!.lines[0]).toEqual({ label: 'c · 2 oy', names: ['a', 'b'], win: true });
    expect([p.state.players.a!.score, p.state.players.b!.score, p.state.players.c!.score]).toEqual([20, 20, 0]);
  });
});

describe('1v1', () => {
  it('seçimler ikisi de oynayana dek gizli, kazanan puan alır', async () => {
    const p = party(['a', 'b']);
    await p.ready;
    await p.send('a', 'duel_challenge', 'b');
    expect(p.views().privates.b!.duel!.action!.command).toBe('duel_respond');
    await p.send('b', 'duel_respond', 'accept');
    await p.send('a', 'duel_pick', 'rock');
    expect(p.views().pub.duels[0]!.picks).toBeUndefined();
    await p.send('b', 'duel_pick', 'scissors');
    expect(p.views().pub.duels[0]!.winnerId).toBe('a');
    expect(p.state.players.a!.breakdown.duel).toBe(10);
  });
  it('yanıtsız meydan okuma düşer', async () => {
    const p = party(['a', 'b']);
    await p.ready;
    await p.send('a', 'duel_challenge', 'b');
    await p.advance(61000);
    expect(p.state.duels).toEqual([]);
  });
});

describe('oyuncu sayısı şartı yok', () => {
  it.each(['know', 'nhie', 'truth_or_dare', 'most_likely', 'vampire'])('%s tek ve iki kişiyle başlar, ilerler', async (game) => {
    for (const names of [['a'], ['a', 'b']]) {
      const p = party(names);
      await p.ready;
      await p.send('a', 'start_game', game);
      expect(p.state.game?.id).toBe(game);
      expect(p.state.notice).toBeNull();
      for (let i = 0; i < 12 && p.state.game; i++) {
        await p.send('a', 'next');
        await p.advance(100000);
        p.views();
      }
    }
  });
});

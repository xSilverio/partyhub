import { describe, expect, it } from 'vitest';
import { party } from './engine';

describe('zorluk yalnızca süren oyuna işler', () => {
  it('oyun sürerken değişen zorluk partinin ayarını ve sonraki oyunu etkilemez', async () => {
    const p = party(['a', 'b', 'c']);
    await p.ready;
    await p.send('a', 'toggle_difficulty', 'medium'); // oyun yok: başlangıç ayarı hafif + orta
    await p.send('a', 'start_game', 'most_likely');
    await p.send('a', 'toggle_difficulty', 'soft');
    await p.send('a', 'toggle_difficulty', 'bold');
    await p.send('b', 'toggle_difficulty', 'extreme'); // GM değil
    await p.send('a', 'toggle_difficulty', 'uydurma');
    expect(p.views().pub.difficulties).toEqual(['medium', 'bold']);
    expect(p.state.difficulties).toEqual(['soft', 'medium']);
    await p.send('a', 'end_game');
    expect(p.views().pub.difficulties).toEqual(['soft', 'medium']);
    await p.send('a', 'start_game', 'nhie');
    expect(p.views().pub.difficulties).toEqual(['soft', 'medium']);
  });

  it('eski kayıttaki oyunda zorluk yoksa partininki geçerlidir', async () => {
    const p = party(['a', 'b', 'c']);
    await p.ready;
    await p.send('a', 'start_game', 'nhie');
    delete p.state.game!.difficulties;
    expect(p.views().pub.difficulties).toEqual(['soft']);
    await p.send('a', 'toggle_difficulty', 'bold');
    expect([p.state.game!.difficulties, p.state.difficulties]).toEqual([['soft', 'bold'], ['soft']]);
  });
});

describe('Ice Breaker zorluğu sohbete özel', () => {
  const chats = async () => {
    const p = party(['a', 'b', 'c', 'd', 'e']);
    await p.ready;
    await p.send('b', 'ice_start', 'c');
    await p.send('c', 'ice_respond', 'accept');
    await p.send('a', 'ice_start', 'd');
    await p.send('d', 'ice_respond', 'accept');
    return p;
  };
  const levels = (p: Awaited<ReturnType<typeof chats>>, id: string) => p.views().privates[id]!.ice!.difficulties;

  it('sohbetteki iki kişi de değiştirir; öteki sohbet, parti ve süren oyun aynı kalır', async () => {
    const p = await chats();
    await p.send('a', 'start_game', 'nhie');
    await p.send('b', 'ice_difficulty', 'extreme');
    await p.send('c', 'ice_difficulty', 'soft');
    expect([levels(p, 'b'), levels(p, 'c')]).toEqual([['extreme'], ['extreme']]);
    expect([levels(p, 'a'), levels(p, 'd')]).toEqual([['soft'], ['soft']]);
    expect([p.views().pub.difficulties, p.state.difficulties]).toEqual([['soft'], ['soft']]);
    // GM'in oyun zorluğu da sohbetlere karışmaz.
    await p.send('a', 'toggle_difficulty', 'bold');
    expect([levels(p, 'a'), levels(p, 'b')]).toEqual([['soft'], ['extreme']]);
  });

  it('sıradaki soru sohbetin kendi zorluğundan çekilir', async () => {
    const p = await chats();
    p.drawn.length = 0;
    await p.send('b', 'ice_difficulty', 'bold');
    expect(p.drawn).toEqual([]); // ekrandaki soru yarıda değişmez
    await p.send('c', 'ice_next', '1');
    await p.send('d', 'ice_next', '1');
    expect(p.drawn).toEqual([['soft', 'bold'], ['soft']]);
  });

  it('son seviye kapanmaz; sohbette olmayan ve bekleyen istek zorluk değiştiremez', async () => {
    const p = await chats();
    await p.send('b', 'ice_difficulty', 'soft');
    await p.send('e', 'ice_difficulty', 'bold');
    await p.send('b', 'ice_difficulty', 'uydurma');
    expect(levels(p, 'b')).toEqual(['soft']);
    await p.send('b', 'ice_end');
    await p.send('b', 'ice_start', 'e');
    await p.send('e', 'ice_difficulty', 'bold');
    await p.send('e', 'ice_respond', 'accept');
    expect(levels(p, 'e')).toEqual(['soft']);
  });
});

// Oyun kartları: zorluk adı, gizlilik rozeti, sığdırma ve kart bilgisinin yalnızca doğru telefona gitmesi.
import { describe, expect, it } from 'vitest';
import { GAMES, GAME_NAMES } from '../src/games';
import { fitSize } from '../src/ui/cards/fit';
import { levelOf, noteFor } from '../src/ui/cards/notes';
import type { PrivateView, PublicGame } from '../src/engine/views';
import { party } from './engine';

const NAMES = ['Ada', 'Bora', 'Can', 'Derya'];

describe('kart yardımcıları', () => {
  it('çarpandan zorluk adını bulur', () => {
    expect([0.8, 1, 1.2, 1.6, 2, undefined].map(levelOf)).toEqual(['soft', 'soft', 'medium', 'bold', 'extreme', undefined]);
  });

  it('uzun kelime küçülür, çok uzunsa alt satıra iner', () => {
    expect(fitSize(48, 200, 300, 22)).toEqual({ size: 48, wrap: false });
    expect(fitSize(48, 600, 300, 22)).toEqual({ size: 24, wrap: false });
    expect(fitSize(48, 900, 300, 22).wrap).toBe(true);
  });

  it('TV kartında gizlilik rozeti çıkmaz', () => {
    for (const id of Object.keys(GAMES).filter((k) => k !== 'duel')) {
      for (const phase of ['write', 'guess', 'play', 'vote', 'night']) expect(noteFor({ id, round: 1, phase } as PublicGame).secret).toBeUndefined();
    }
  });

  it('yazma aşamasında telefonda gizlilik rozeti çıkar', () => {
    const me = { game: {} } as PrivateView;
    for (const id of ['whowrote', 'twotruths']) expect(noteFor({ id, round: 1, phase: 'write' } as PublicGame, me).secret).toBeTruthy();
  });

  it('adlar tek kaynaktan gelir', () => {
    expect(GAME_NAMES).toEqual(Object.fromEntries(Object.entries(GAMES).map(([id, g]) => [id, g.name])));
  });
});

describe('kelime kartı', () => {
  it('Tabu kartı takım arkadaşına ve TV\'ye gitmez', async () => {
    const p = party(NAMES);
    await p.ready;
    await p.send('Ada', 'start_game', 'taboo');
    const describer = p.views().pub.game!.activeId!;
    await p.send(describer, 'act', 'start');
    const { pub, privates } = p.views();
    const word = privates[describer]!.game!.card!.word;
    const team = privates[describer]!.game!.team;
    expect(JSON.stringify(pub)).not.toContain(word);
    for (const n of NAMES.filter((x) => x !== describer)) {
      const card = privates[n]!.game!.card;
      if (privates[n]!.game!.team === team) expect(JSON.stringify(privates[n])).not.toContain(word);
      else expect(card).toMatchObject({ word, telling: false });
    }
  });

  it('Sessiz Sinema filmi yalnızca anlatana gider', async () => {
    const p = party(NAMES);
    await p.ready;
    await p.send('Ada', 'start_game', 'charades');
    const actor = p.views().pub.game!.activeId!;
    const { pub, privates } = p.views();
    const film = privates[actor]!.game!.card!.word;
    expect(JSON.stringify(pub)).not.toContain(film);
    for (const n of NAMES.filter((x) => x !== actor)) expect(JSON.stringify(privates[n])).not.toContain(film);
  });
});

describe('eski oyun adları', () => {
  it('ekrana giden hiçbir dosyada kalmadı', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    const files = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.(ts|tsx|css)$/.test(f));
    const old = /1v1|kim kendine benziyor|never have i ever|truth or dare/i;
    expect(files.filter((f) => old.test(readFileSync(`src/${f}`, 'utf8')))).toEqual([]);
  });

  it('oyun adları yalnızca games.ts içinde yazılır', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    const files = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !/games\.ts$/.test(f));
    // Harfle devam eden sözcükler ("Düellocu") oyun adı sayılmaz.
    const name = new RegExp(`(${Object.values(GAMES).map((g) => g.short).join('|')})(?!\\p{L})`, 'u');
    const hits = files.flatMap((f) =>
      readFileSync(`src/${f}`, 'utf8').split('\n')
        .filter((l) => !/^\s*(\/\/|\/?\*)|\{\/\*/.test(l) && name.test(l.replace(/\/\/.*|\/\*.*\*\//, '')))
        .map((l) => `${f}: ${l.trim().slice(0, 90)}`));
    expect(hits).toEqual([]);
  });
});

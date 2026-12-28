import { describe, expect, it } from 'vitest';
import { party } from './engine';

describe('GM devri', () => {
  it('yalnız GM devreder; eski GM yetkisini kaybeder', async () => {
    const p = party(['a', 'b', 'c']);
    await p.ready;
    await p.send('b', 'transfer_gm', 'b');
    expect(p.state.gmId).toBe('a');
    await p.send('a', 'transfer_gm', 'yok');
    expect(p.state.gmId).toBe('a');
    await p.send('a', 'transfer_gm', 'b');
    expect(p.views().pub.gmId).toBe('b');
    await p.send('a', 'set_theme', 'obsidian');
    expect(p.state.theme).toBe('neon');
    await p.send('b', 'set_theme', 'obsidian');
    expect(p.state.theme).toBe('obsidian');
  });
});

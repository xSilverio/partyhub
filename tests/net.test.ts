import { describe, expect, it } from 'vitest';
import { localTransport } from '../src/net/local';
import { sessionStore } from '../src/net/session';
import { memoryKV } from './helpers';

const HOST = 'h'.repeat(40);
const ALI = 'a'.repeat(40);
const VELI = 'v'.repeat(40);

describe('local transport', () => {
  it('pull komutları bir kez verir', async () => {
    const t = localTransport(memoryKV());
    await t.createRoom('ABCD', HOST);
    await t.send('ABCD', ALI, 'join', { name: 'Ali' });
    await t.heartbeat('ABCD', ALI);
    const first = await t.pull('ABCD', HOST);
    expect(first.commands.map((c) => c.type)).toEqual(['join']);
    expect(Object.keys(first.presence)).toEqual([first.commands[0]!.playerId]);
    expect((await t.pull('ABCD', HOST)).commands).toEqual([]);
  });
  it('özel durum yalnızca sahibine döner, host taklit edilemez', async () => {
    const t = localTransport(memoryKV());
    await t.createRoom('ABCD', HOST);
    await t.send('ABCD', ALI, 'join');
    const id = (await t.pull('ABCD', HOST)).commands[0]!.playerId;
    await t.publish('ABCD', HOST, { v: 1 }, { [id]: { role: 'vampire' } });
    expect(await t.getPrivate('ABCD', ALI)).toEqual({ role: 'vampire' });
    expect(await t.getPrivate('ABCD', VELI)).toBeNull();
    await expect(t.pull('ABCD', VELI)).rejects.toThrow('forbidden');
    await expect(t.createRoom('ABCD', VELI)).rejects.toThrow('room_taken');
  });
});

describe('oturum', () => {
  it('rejoin aynı token; yalnızca left/kicked sıfırlar', () => {
    const s = sessionStore(memoryKV());
    const a = s.join('ABCD', 'Ali');
    expect(s.join('ABCD', 'Ali').sessionToken).toBe(a.sessionToken);
    expect(s.settle('active')).toBe(false);
    expect(s.settle(undefined)).toBe(false);
    expect(s.load()?.sessionToken).toBe(a.sessionToken);
    expect(s.settle('kicked')).toBe(true);
    expect(s.load()).toBeNull();
    expect(s.join('ABCD', 'Ali').sessionToken).not.toBe(a.sessionToken);
  });
});

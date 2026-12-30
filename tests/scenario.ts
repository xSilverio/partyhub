// Aynı uçtan uca senaryo hem PGlite sözleşme testinde hem gerçek Supabase doğrulamasında koşar.
import { expect } from 'vitest';
import { playerIdFor, randomToken, roomCode } from '../src/net/ids';
import type { Transport } from '../src/net/transport';

export async function roundtrip(t: Transport<unknown, unknown>): Promise<void> {
  const [host, ali, other] = [randomToken(), randomToken(), randomToken()];
  const code = roomCode(7);
  const id = await playerIdFor(ali);

  await t.createRoom(code, host);
  await t.createRoom(code, host); // TV yenilemesi
  await expect(t.createRoom(code, other)).rejects.toThrow('room_taken');
  await t.send(code, ali, 'join', { name: 'Ali' });
  await t.send(code, ali, 'leave');
  await t.heartbeat(code, ali);
  await expect(t.pull(code, other)).rejects.toThrow('forbidden');

  const inbox = await t.pull(code, host);
  expect(inbox.commands.map((c) => [c.playerId, c.type, c.payload])).toEqual([
    [id, 'join', { name: 'Ali' }],
    [id, 'leave', {}],
  ]);
  expect(inbox.presence[id]).toBeLessThan(10000);
  expect((await t.pull(code, host)).commands).toEqual([]);

  await t.publish(code, host, { v: 1 }, { [id]: { role: 'seer' } });
  expect(await t.getPublic(code)).toEqual({ v: 1 });
  expect(await t.getPrivate(code, ali)).toEqual({ role: 'seer' });
  expect(await t.getPrivate(code, other)).toBeNull();
  await expect(t.send('YOKODA', ali, 'join')).rejects.toThrow('no_room');
}

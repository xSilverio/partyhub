// schema.sql gerçek Postgres motorunda (PGlite) anon rolüyle sınanır.
import { PGlite } from '@electric-sql/pglite';
import schema from '../supabase/schema.sql?raw';
import { beforeAll, describe, expect, it } from 'vitest';
import { playerIdFor } from '../src/net/ids';

const HOST = 'h'.repeat(40);
const ALI = 'a'.repeat(40);
const VELI = 'v'.repeat(40);

describe('supabase şeması', () => {
  const db = new PGlite();
  const one = async (sql: string, args: unknown[] = []) =>
    (await db.query<{ r: any }>(`select ${sql} as r`, args)).rows[0]!.r;

  beforeAll(async () => {
    await db.exec('create role anon; create role authenticated; grant usage on schema public to anon;');
    await db.exec(schema);
    await db.exec(schema); // tekrar çalıştırılabilir
    await db.exec('set role anon');
  }, 60000);

  it('tablolar anon için kapalı', async () => {
    for (const t of ['ph_rooms', 'game_private_states', 'ph_commands', 'ph_presence']) {
      await expect(db.query(`select * from ${t}`)).rejects.toThrow(/permission denied/);
    }
    await expect(one('ph_assert_host($1,$2)', ['ABCD', HOST])).rejects.toThrow(/permission denied/);
  });

  it('komut çekme, gizli durum ve host yetkisi', async () => {
    await one('create_room($1,$2)', ['ABCD', HOST]);
    await expect(one('create_room($1,$2)', ['ABCD', VELI])).rejects.toThrow('room_taken');
    await one('push_command($1,$2,$3,$4)', ['ABCD', ALI, 'join', { name: 'Ali' }]);
    await one('heartbeat($1,$2)', ['ABCD', ALI]);
    await expect(one('pull_commands($1,$2)', ['ABCD', VELI])).rejects.toThrow('forbidden');
    const inbox = await one('pull_commands($1,$2)', ['ABCD', HOST]);
    const id = await playerIdFor(ALI);
    expect(inbox.commands).toMatchObject([{ playerId: id, type: 'join', payload: { name: 'Ali' } }]);
    expect(Object.keys(inbox.presence)).toEqual([id]);
    expect((await one('pull_commands($1,$2)', ['ABCD', HOST])).commands).toEqual([]);

    await one('publish_state($1,$2,$3,$4)', ['ABCD', HOST, { v: 1 }, { [id]: { role: 'seer' } }]);
    expect(await one('get_public($1)', ['ABCD'])).toEqual({ v: 1 });
    expect(await one('get_private($1,$2)', ['ABCD', ALI])).toEqual({ role: 'seer' });
    expect(await one('get_private($1,$2)', ['ABCD', VELI])).toBeNull();
  });
});

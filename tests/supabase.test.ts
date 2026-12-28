// İstemci <-> şema sözleşmesi: supabaseTransport'un RPC çağrıları PGlite üzerinde anon rolüyle yürütülür.
import { PGlite } from '@electric-sql/pglite';
import { afterAll, describe, expect, it, vi } from 'vitest';
import schema from '../supabase/schema.sql?raw';
import { resolveSupabase } from '../src/net/config';
import { describeSyncError } from '../src/net/errors';
import { supabaseTransport } from '../src/net/supabase';
import { roundtrip } from './scenario';

afterAll(() => vi.unstubAllGlobals());

describe('supabase istemcisi', () => {
  it('RPC adları ve argümanları şemayla uyuşur', async () => {
    const db = new PGlite();
    await db.exec('create role anon; create role authenticated; grant usage on schema public to anon;');
    await db.exec(schema);
    await db.exec('set role anon');
    vi.stubGlobal('fetch', async (url: string, init: { body: string }) => {
      const fn = url.split('/rpc/')[1]!;
      const args = Object.entries(JSON.parse(init.body) as Record<string, unknown>);
      const list = args.map(([name], i) => `${name} => $${i + 1}`).join(', ');
      try {
        const res = await db.query<{ r: unknown }>(`select ${fn}(${list}) as r`, args.map(([, v]) => v));
        const r = res.rows[0]!.r;
        // PostgREST void fonksiyonda boş gövde döner.
        return new Response(r === '' || r === undefined ? null : JSON.stringify(r), { status: 200 });
      } catch (e) {
        return new Response(JSON.stringify({ message: (e as Error).message }), { status: 400 });
      }
    });
    await roundtrip(supabaseTransport('https://x.supabase.co', 'sb_publishable_test'));
  }, 60000);
});

describe('ayar doğrulama', () => {
  const jwt = (role: string) => `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ role }))}.sig`;
  it('boşsa yerel mod, URL temizlenir', () => {
    expect(resolveSupabase('', undefined)).toBeNull();
    expect(resolveSupabase(' https://x.supabase.co/rest/v1/ ', jwt('anon'))!.url).toBe('https://x.supabase.co');
  });
  it('eksik ve gizli anahtar reddedilir', () => {
    expect(() => resolveSupabase('https://x.supabase.co', '')).toThrow('birlikte');
    expect(() => resolveSupabase('https://x.supabase.co', 'sb_secret_abc')).toThrow('Gizli');
    expect(() => resolveSupabase('https://x.supabase.co', jwt('service_role'))).toThrow('Gizli');
    expect(() => resolveSupabase('x.supabase.co', 'sb_publishable_a')).toThrow('https');
  });
  it('hata mesajları yol gösterir', () => {
    expect(describeSyncError('supabase create_room: 404 {"code":"PGRST202"}')).toContain('schema.sql');
    expect(describeSyncError('supabase get_public: 401 {"message":"Invalid API key"}')).toContain('anahtar');
  });
});

// Gerçek Supabase projesini doğrular: .env.local doldurup `npm run verify:supabase`.
// Normal testlerde atlanır. Bıraktığı deneme odası 1 gün sonra temizlenir.
import { describe, expect, it } from 'vitest';
import { resolveSupabase } from '../src/net/config';
import { supabaseTransport } from '../src/net/supabase';
import { roundtrip } from './scenario';

describe.runIf(import.meta.env.MODE === 'live')('canlı Supabase', () => {
  const config = () => {
    const c = resolveSupabase(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);
    if (!c) throw new Error('.env.local içinde VITE_SUPABASE_URL ve VITE_SUPABASE_ANON_KEY yok.');
    return c;
  };

  it('tablolar anon anahtarıyla okunamaz', async () => {
    const { url, key } = config();
    for (const table of ['ph_rooms', 'game_private_states', 'ph_commands', 'ph_presence']) {
      const headers: Record<string, string> = { apikey: key };
      if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
      const res = await fetch(`${url}/rest/v1/${table}?select=*&limit=1`, { headers });
      expect([401, 403], `${table}: ${res.status}`).toContain(res.status);
    }
  }, 30000);

  it('oda, komut, gizli durum uçtan uca', async () => {
    const { url, key } = config();
    await roundtrip(supabaseTransport(url, key));
  }, 60000);
});

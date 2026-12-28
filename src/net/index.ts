import { resolveSupabase } from './config';
import { localTransport } from './local';
import { supabaseTransport } from './supabase';
import type { Transport } from './transport';

export function createTransport<Pub, Priv>(): Transport<Pub, Priv> {
  const config = resolveSupabase(
    import.meta.env.VITE_SUPABASE_URL as string | undefined,
    import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined,
  );
  return config ? supabaseTransport<Pub, Priv>(config.url, config.key) : localTransport<Pub, Priv>();
}

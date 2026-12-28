import { localTransport } from './local';
import { supabaseTransport } from './supabase';
import type { Transport } from './transport';

export function createTransport<Pub, Priv>(): Transport<Pub, Priv> {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  return url && key ? supabaseTransport<Pub, Priv>(url, key) : localTransport<Pub, Priv>();
}

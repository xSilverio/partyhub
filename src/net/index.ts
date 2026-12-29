import { resolveFirebase, resolveSupabase } from './config';
import { firebaseTransport } from './firebase';
import { localTransport } from './local';
import { supabaseTransport } from './supabase';
import type { Transport } from './transport';

export function createTransport<Pub, Priv>(): Transport<Pub, Priv> {
  // Firebase ayarlıysa öncelik onda; yoksa Supabase, o da yoksa yerel mod.
  const firebase = resolveFirebase(
    import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
    import.meta.env.VITE_FIREBASE_DATABASE_URL as string | undefined,
  );
  if (firebase) return firebaseTransport<Pub, Priv>(firebase);
  const config = resolveSupabase(
    import.meta.env.VITE_SUPABASE_URL as string | undefined,
    import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined,
  );
  return config ? supabaseTransport<Pub, Priv>(config.url, config.key) : localTransport<Pub, Priv>();
}

// Supabase ayarlarının doğrulanması. vite.config.ts de kullanır: hatalı ayarda build durur,
// böylece gizli anahtar yayınlanan pakete hiç girmez.
export interface SupabaseConfig {
  url: string;
  key: string;
}

export interface FirebaseConfig {
  apiKey: string;
  databaseURL: string;
}

/** İkisi de boşsa null. Web anahtarı herkese açıktır; güvenlik veritabanı kurallarındadır. */
export function resolveFirebase(rawKey?: string, rawUrl?: string): FirebaseConfig | null {
  const apiKey = (rawKey ?? '').trim();
  const databaseURL = (rawUrl ?? '').trim().replace(/\/+$/, '');
  if (!apiKey && !databaseURL) return null;
  if (!apiKey || !databaseURL) throw new Error('VITE_FIREBASE_API_KEY ve VITE_FIREBASE_DATABASE_URL birlikte verilmeli.');
  if (!apiKey.startsWith('AIza')) throw new Error('VITE_FIREBASE_API_KEY web uygulamasının apiKey değeri olmalı (hizmet hesabı anahtarı değil).');
  if (!/^https:\/\/[\w-]+(\.[\w-]+)?\.(firebasedatabase\.app|firebaseio\.com)$/.test(databaseURL)) {
    throw new Error('VITE_FIREBASE_DATABASE_URL bir Realtime Database adresi olmalı.');
  }
  return { apiKey, databaseURL };
}

function jwtRole(key: string): string | null {
  try {
    const body = key.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/');
    return (JSON.parse(atob(body)) as { role?: string }).role ?? null;
  } catch {
    return null;
  }
}

/** İkisi de boşsa null (yerel mod). Eksik veya tehlikeli ayarda hata fırlatır. */
export function resolveSupabase(rawUrl?: string, rawKey?: string): SupabaseConfig | null {
  const url = (rawUrl ?? '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
  const key = (rawKey ?? '').trim();
  if (!url && !key) return null;
  if (!url || !key) throw new Error('VITE_SUPABASE_URL ve VITE_SUPABASE_ANON_KEY birlikte verilmeli.');
  if (!/^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)/.test(url)) throw new Error('VITE_SUPABASE_URL https:// ile başlamalı.');
  if (key.startsWith('sb_secret_') || jwtRole(key) === 'service_role') {
    throw new Error('Gizli (service_role / sb_secret_) anahtar kullanılamaz; publishable veya anon anahtarı verin.');
  }
  return { url, key };
}

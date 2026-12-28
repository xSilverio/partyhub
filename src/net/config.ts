// Supabase ayarlarının doğrulanması. vite.config.ts de kullanır: hatalı ayarda build durur,
// böylece gizli anahtar yayınlanan pakete hiç girmez.
export interface SupabaseConfig {
  url: string;
  key: string;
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

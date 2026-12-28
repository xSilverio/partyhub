const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function randomToken(bytes = 24): string {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function roomCode(length = 4): string {
  const a = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(a, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

/** Oyuncu kimliği token'dan türetilir (SQL'deki ph_pid ile aynı); token bilinmeden taklit edilemez. */
export async function playerIdFor(token: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}

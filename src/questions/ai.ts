// Gemini istemcisi. Anahtar yalnızca bu cihazın localStorage'ında, süreli ("oturumluk") tutulur;
// senkron katmanına veya depoya asla yazılmaz.
import type { KV } from '../net/local';
import { snap } from '../score';

const KEY = 'ph.aikey';
export const KEY_TTL_MS = 12 * 60 * 60 * 1000;
export const AI_MODEL = 'gemini-flash-latest';

export function aiKeyStore(kv: KV = localStorage, now = () => Date.now()) {
  return {
    set(key: string): void {
      if (key.trim()) kv.setItem(KEY, JSON.stringify({ key: key.trim(), savedAt: now() }));
      else kv.removeItem(KEY);
    },
    get(): string | null {
      try {
        const v = JSON.parse(kv.getItem(KEY) ?? 'null') as { key: string; savedAt: number } | null;
        if (v && now() - v.savedAt < KEY_TTL_MS) return v.key;
      } catch {
        /* bozuk kayıt: sil */
      }
      kv.removeItem(KEY);
      return null;
    },
    clear: () => kv.removeItem(KEY),
  };
}

export async function geminiJson(apiKey: string, prompt: string, timeoutMs = 8000): Promise<unknown> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${AI_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`gemini ${res.status}`);
  const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  return JSON.parse(body.candidates?.[0]?.content?.parts?.[0]?.text ?? 'null');
}

/** Gemini yanıtı: [{text, x}]. Çarpanı eksik olan öğe `fallback` alır. */
export function parseQuestions(value: unknown, fallback: number): { text: string; x: number; partner?: boolean }[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const raw = typeof item === 'string' ? { text: item } : (item as { text?: unknown; x?: unknown } | null);
    const given = typeof raw?.text === 'string' ? raw.text.trim() : '';
    const partner = given.startsWith('@');
    const text = given.replace(/^@\s*/, '');
    if (text.length <= 3 || text.length >= 240) return [];
    return [{ text, x: snap(Number((raw as { x?: unknown }).x ?? fallback) || fallback), ...(partner ? { partner } : {}) }];
  });
}

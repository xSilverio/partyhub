// Ortak görünüm her değişiklikte bütün telefonlara iner; veritabanı da inen veriyi sayar.
// Bu yüzden tam görünüm (taban) seyrek yazılır, her değişiklikte yalnızca tabandan farklı alanlar gider.

/** Telefona giden küçük metin. `base` yoksa metnin kendisi tam görünümdür. */
interface Patch {
  base: string;
  set: Record<string, unknown>;
}

export interface Update {
  text: string;
  /** Yalnızca taban yenilendiğinde. */
  base?: string;
}

export function splitter(newId: () => string) {
  let id = '';
  let base = new Map<string, string>();
  let size = 0;
  let last = new Map<string, string>();
  /** Son tabandan beri değişmediği hâlde yeniden gönderilen bayt. */
  let wasted = 0;

  return {
    /** Saati (`at`) dışında değişen bir şey yoksa null. */
    next(view: object): Update | null {
      const now = new Map<string, string>();
      for (const [k, v] of Object.entries(view)) if (v !== undefined) now.set(k, JSON.stringify(v));
      const same = now.size === last.size && [...now].every(([k, v]) => k === 'at' || last.get(k) === v);
      if (same) return null;
      const diff = [...now].filter(([k, v]) => base.get(k) !== v);
      wasted += diff.reduce((n, [k, v]) => n + (last.get(k) === v ? v.length : 0), 0);
      last = now;
      // Boşa giden toplam, tabanı bir kez daha göndermeye değince taban yenilenir.
      const fresh = !id || wasted >= size || [...base.keys()].some((k) => !now.has(k));
      if (!fresh) return { text: `{"base":"${id}","set":{${diff.map(([k, v]) => `${JSON.stringify(k)}:${v}`).join()}}}` };
      id = newId();
      base = now;
      wasted = 0;
      const text = JSON.stringify(view);
      size = text.length;
      return { text: `{"base":"${id}","set":{}}`, base: `{"id":"${id}","view":${text}}` };
    },
    /** Yazma başarısız olduysa bir sonraki gönderim eksiksiz olur. */
    reset() {
      id = '';
      last = new Map();
      base = new Map();
      size = wasted = 0;
    },
  };
}

/** Görünümü kurar; tabanı henüz gelmediyse undefined. */
export function join<Pub>(text: string, base: string | null): Pub | undefined {
  const patch = JSON.parse(text) as Patch;
  if (typeof patch.base !== 'string') return patch as Pub;
  const full = base ? (JSON.parse(base) as { id: string; view: object }) : null;
  return full?.id === patch.base ? ({ ...full.view, ...patch.set } as Pub) : undefined;
}

/** Tabanı bilmek gerekir mi? */
export const isPatch = (text: string) => text.startsWith('{"base":');

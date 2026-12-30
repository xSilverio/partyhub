// Düello türleri ve tur sayıları; motor, telefon ve TV ortak kullanır.
export const DUEL_KINDS = {
  rps: { icon: '✂️', name: 'Taş Kağıt Makas', how: 'İkiniz de gizlice seçersiniz; seçimler birlikte açılır.' },
  reflex: { icon: '⚡', name: 'Refleks', how: 'Ekran yeşile dönünce hemen dokun. Erken dokunan turu kaybeder.' },
} as const;
export type DuelKind = keyof typeof DUEL_KINDS;
export const isDuelKind = (v: string): v is DuelKind => Object.hasOwn(DUEL_KINDS, v);

/** Art arda kaç tur oynanabilir. */
export const DUEL_ROUNDS = [1, 3, 5, 7];

export const EARLY = 'early';
/** Bundan hızlısı tepki değil tahmindir; erken sayılır. */
export const MIN_REFLEX_MS = 100;

const HANDS: Record<string, string> = { rock: '🪨', paper: '📄', scissors: '✂️' };
/** Bir seçimin ekranda görünen hâli: el simgesi ya da süre. */
export const showPick = (pick: string | undefined) => (!pick ? '' : pick === EARLY ? 'erken' : (HANDS[pick] ?? `${pick} ms`));

/** "2 – 1": önce `a`nın kazandığı tur sayısı. */
export const scoreText = (d: { wins?: Record<string, number> }, a: string, b: string) => `${d.wins?.[a] ?? 0} – ${d.wins?.[b] ?? 0}`;

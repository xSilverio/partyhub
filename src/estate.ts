// "Mahalle Kimin?" tahtası: kareler, fiyatlar ve şans kartları. Motor, TV ve telefon buradan okur.
export type TileKind = 'start' | 'lot' | 'penalty' | 'luck' | 'tax' | 'jail' | 'park' | 'police';

export interface Tile {
  kind: TileKind;
  name: string;
  /** Satılık yerin sokağı (STREETS sırası) ve fiyatı. */
  street?: number;
  price?: number;
}

const lot = (name: string, street: number, price: number): Tile => ({ kind: 'lot', name, street, price });
const PENALTY: Tile = { kind: 'penalty', name: 'D/C Ceza' };
const LUCK: Tile = { kind: 'luck', name: 'Şans' };

export const STREETS = [
  { name: 'Çarşı', color: '#f0a03c' },
  { name: 'Lezzet Sokağı', color: '#ec5c6c' },
  { name: 'Eğlence Sokağı', color: '#3fb6e8' },
  { name: 'Gece Sokağı', color: '#b46cf0' },
  { name: 'Sahil', color: '#38c48c' },
] as const;

/** Saat yönünde, başlangıçtan itibaren. Köşeler: 0, 9, 14, 23. */
export const TILES: Tile[] = [
  { kind: 'start', name: 'Başlangıç' },
  lot('Simitçi', 0, 100), lot('Bakkal', 0, 100), PENALTY, lot('Kuaför', 0, 120), lot('Çay Bahçesi', 1, 160), LUCK, lot('Pideci', 1, 160), PENALTY,
  { kind: 'jail', name: 'Kodes' },
  lot('Dondurmacı', 1, 180), PENALTY, lot('Oyun Salonu', 2, 220), lot('Sinema', 2, 220),
  { kind: 'park', name: 'Park' },
  lot('Bowling', 2, 240), LUCK, lot('Karaoke', 3, 280), PENALTY, lot('Dans Pisti', 3, 280), lot('Konser Alanı', 3, 300), { kind: 'tax', name: 'Vergi' }, lot('Otel', 4, 340),
  { kind: 'police', name: 'Polis' },
  PENALTY, lot('Yat Limanı', 4, 360), LUCK, lot('Gökdelen', 4, 400),
];
export const JAIL = TILES.findIndex((t) => t.kind === 'jail');

export const MONEY = { start: 1000, lap: 200, tax: 100, skip: 100, bail: 50 } as const;
/** Bir yer en fazla bu kadar kat çıkar. */
export const MAX_LEVEL = 3;
const RENT = [0.25, 0.5, 0.9, 1.4];

export const buildCost = (tile: number) => TILES[tile]!.price! / 2;
const five = (n: number) => Math.round(n / 5) * 5;
/** `whole`: sokağın tamamı aynı kişide; kira ikiye katlanır. */
export const rentOf = (tile: number, level: number, whole: boolean) => five(TILES[tile]!.price! * RENT[level]!) * (whole ? 2 : 1);
export const streetTiles = (street: number) => TILES.flatMap((t, i) => (t.street === street ? [i] : []));
export const ownsStreet = (lots: Lots, owner: string, street: number) => streetTiles(street).every((i) => lots[i]?.owner === owner);
export const wrap = (at: number) => ((at % TILES.length) + TILES.length) % TILES.length;

export type Lots = Record<number, { owner: string; level: number }>;

export interface LuckCard {
  text: string;
  /** Kasadan gelen (+) ya da ortaya ödenen (-) para. */
  money?: number;
  /** Her oyuncudan alınan (+) ya da her oyuncuya verilen (-) para. */
  each?: number;
  /** En zengin oyuncudan alınan para. */
  richest?: number;
  /** Sahip olunan her yer için ödenen para. */
  perLot?: number;
  steps?: number;
  go?: 'start' | 'penalty' | 'jail';
  again?: true;
}

export const LUCK_CARDS: LuckCard[] = [
  { text: 'Doğum günün! Herkes sana 30 altın verir.', each: 30 },
  { text: 'Masaya çaylar senden: herkese 20 altın.', each: -20 },
  { text: 'Yolda cüzdan buldun, sahibi ödül verdi: 100 altın.', money: 100 },
  { text: 'Telefonunun ekranı çatladı: 80 altın öde.', money: -80 },
  { text: 'Eski ceketinin cebinden 120 altın çıktı.', money: 120 },
  { text: 'Taksi yanlış yoldan gitti: 60 altın öde.', money: -60 },
  { text: 'En zengin oyuncu sana 100 altın verir.', richest: 100 },
  { text: 'Tadilat zamanı: her yerin için 30 altın öde.', perLot: 30 },
  { text: 'Başlangıca git, tur paranı al.', go: 'start' },
  { text: 'Sıradaki D/C Ceza karesine yürü.', go: 'penalty' },
  { text: 'Komşular gürültüden şikâyet etti: kodese!', go: 'jail' },
  { text: 'Kestirme yol buldun: 5 kare ilerle.', steps: 5 },
  { text: 'Anahtarını unuttun: 3 kare geri dön.', steps: -3 },
  { text: 'Zarlar seni sevdi: bir daha at.', again: true },
];

/** Zarın yuvarlanma ve taşın bir kare yürüme süresi; motor bekler, TV aynı sürede oynatır. */
export const DICE_MS = 1300;
export const STEP_MS = 270;

/** Oyuncu sayısına göre el sayısı: kalabalıkta da oyun yarım saati bulmasın. */
export const lapsFor = (players: number) => Math.max(4, Math.min(10, Math.round(60 / Math.max(1, players))));

/** Oyuncunun taş ve tapu rengi; masaya oturuş sırasıyla. */
export const COLORS = ['#ff5a5a', '#4aa8ff', '#ffd23d', '#4ade80', '#c77dff', '#ff9a3c', '#2ee6d6', '#ff7ac8', '#b8e04a', '#8c9cff', '#e8b88c', '#f4f0ff', '#a83c5c', '#2f8a6a', '#8a6cd8', '#9aa4b8'];

export interface EstateView {
  lap: number;
  laps: number;
  /** Parkta biriken para. */
  pot: number;
  seats: { id: string; cash: number; worth: number; at: number; color: string; jail?: boolean }[];
  lots: Lots;
  /** Son yürüyüş; `n` her yürüyüşte artar. Zar atılmadan yürünürse `dice` yoktur. */
  move?: { n: number; id: string; from: number; steps: number; dice?: [number, number] };
  note?: { icon: string; text: string };
  /** Açık şans kartının yazısı. */
  luck?: string;
  /** Ceza kartının sebebi. */
  why?: 'tile' | 'debt' | 'jail';
  offer?: { tile: number; cost: number; build?: boolean };
}

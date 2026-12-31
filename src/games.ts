// Oyun adlarının tek kaynağı: ekranlar, açılış başlıkları, avantajlar, ödüller ve kayıtlar buradan okur.
// Anahtarlar (ID) kayıtlı partilerde ve soru verisinde kullanılır; değiştirilmez.
import type { ScoreKey } from './types';

interface GameInfo {
  name: string;
  /** Cümle içinde kullanılan, noktalama taşımayan ad. */
  short: string;
  icon: string;
  /** Kartın altındaki tek satırlık kural. */
  rule: string;
  /** Açılış başlığında ilk satıra sığan sözcük sayısı; yoksa tek satır. */
  splash?: number;
  /** Büyük harfe çevirirken kullanılan dil. */
  lang?: string;
}

export const GAMES: Record<ScoreKey, GameInfo> = {
  ice_breaker: { name: 'Ice Breaker', short: 'Ice Breaker', icon: '🧊', rule: 'Puan yok, amaç tanışmak.', lang: 'en' },
  nhie: { name: 'Ben Hiç...', short: 'Ben Hiç', icon: '🙋', rule: 'Yaptığını itiraf eden puan alır.' },
  truth_or_dare: { name: 'Doğruluk mu Cesaret mi', short: 'Doğruluk mu Cesaret mi', icon: '🔥', rule: 'Yalnızca tamamlayan puan alır.', splash: 2 },
  most_likely: { name: 'En Çok Kim...?', short: 'En Çok Kim', icon: '🗳️', rule: 'Çoğunluğun seçtiği kişiye oy veren puan alır.' },
  vampire: { name: 'Vampir Köylü', short: 'Vampir Köylü', icon: '🧛', rule: 'Rolünü gizli tut.' },
  duel: { name: 'Düello', short: 'Düello', icon: '⚔️', rule: 'Her turu kazanan puan alır.' },
  know: { name: 'Beni Tanıyor musun?', short: 'Beni Tanıyor musun', icon: '🎯', rule: 'Doğru tahmin puan getirir.', splash: 2 },
  lookalike: { name: 'Tıpkısının Aynısı', short: 'Tıpkısının Aynısı', icon: '🪞', rule: 'Her turu geçen puan alır, şampiyon en çoğunu.', splash: 1 },
  whowrote: { name: 'Kim Yazdı?', short: 'Kim Yazdı', icon: '✉️', rule: 'Yazanı bilen puan alır; kimse bilemezse yazan alır.' },
  taboo: { name: 'Tabu', short: 'Tabu', icon: '🤐', rule: 'Yasaklı kelimeleri söylemeden anlat.' },
  wavelength: { name: 'Aynı Dalga', short: 'Aynı Dalga', icon: '〰️', rule: 'Takım arkadaşınla aynı cevabı yaz.' },
  charades: { name: 'Sessiz Sinema', short: 'Sessiz Sinema', icon: '🎬', rule: 'İlk bilen kazanır.', splash: 1 },
  twotruths: { name: 'İki Doğru Bir Yalan', short: 'İki Doğru Bir Yalan', icon: '🤥', rule: 'Yalanı bulan puan alır.', splash: 2 },
  estate: { name: 'Mahalle Kimin?', short: 'Mahalle Kimin', icon: '🎲', rule: 'Oyun sonunda en zengin üç kişi puan alır; ceza kartını yapan da.', splash: 1 },
};

/** Bir oyunun farklı oynanışı. Puanlar ve kayıtlar asıl oyunun kimliğiyle tutulur; yalnızca görünen metin değişir. */
export type GameMode = 'funny';
const MODES: Partial<Record<ScoreKey, Record<GameMode, GameInfo>>> = {
  lookalike: { funny: { name: 'Tipe Bak!', short: 'Tipe Bak', icon: '🤪', rule: 'En çok güldüren kazanır; her turu geçen puan alır.' } },
};
/** Oyunun, seçilen oynanışa göre ekranda görünen bilgisi. */
export const infoOf = (game: ScoreKey, mode?: GameMode): GameInfo => (mode && MODES[game]?.[mode]) || GAMES[game];
export const hasMode = (game: ScoreKey, mode: string): mode is GameMode => Object.hasOwn(MODES[game] ?? {}, mode);

export const GAME_NAMES = Object.fromEntries(Object.entries(GAMES).map(([id, g]) => [id, g.name])) as Record<ScoreKey, string>;

/** Açılış sahnesindeki büyük harfli başlık, en fazla iki satır. */
export function splashTitle(game: ScoreKey, mode?: GameMode): string[] {
  const { name, splash, lang = 'tr' } = infoOf(game, mode);
  const words = name.toLocaleUpperCase(lang).split(' ');
  return splash ? [words.slice(0, splash).join(' '), words.slice(splash).join(' ')] : [words.join(' ')];
}

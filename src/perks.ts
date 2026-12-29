// Lobide seçilen küçük avantajlar. Hiçbiri puan düşürmez; her biri yalnızca kendi sahibine ek puan verir.
import { GAMES } from './games';
import type { Ctx, HostState } from './engine/state';
import type { Player, ScoreKey } from './types';

interface Perk {
  icon: string;
  name: string;
  desc: string;
  /** `base`: bu seferki puan. Dönen değer ek puandır. */
  bonus(ctx: Ctx, player: Player, key: ScoreKey, base: number, asPartner: boolean): number;
}

const share = (base: number, part: number) => Math.max(1, Math.round(base * part));
const only = (game: ScoreKey, part: number): Perk['bonus'] => (_ctx, _p, key, base) => (key === game ? share(base, part) : 0);

export const PERKS = {
  lucky: { icon: '🍀', name: 'Şanslı', desc: 'Puan aldığında %20 ihtimalle +4.', bonus: (ctx) => (ctx.rng() < 0.2 ? 4 : 0) },
  brave: { icon: '🔥', name: 'Cesur Yürek', desc: `${GAMES.truth_or_dare.short} puanların %20 fazla.`, bonus: only('truth_or_dare', 0.2) },
  open: { icon: '🙋', name: 'Açık Sözlü', desc: `${GAMES.nhie.short} puanların %20 fazla.`, bonus: only('nhie', 0.2) },
  crowd: { icon: '🗳️', name: 'Halkın Nabzı', desc: `${GAMES.most_likely.short} puanların %20 fazla.`, bonus: only('most_likely', 0.2) },
  night: { icon: '🌙', name: 'Gece Kuşu', desc: `${GAMES.vampire.short} puanın %20 fazla.`, bonus: only('vampire', 0.2) },
  reader: { icon: '🎯', name: 'İnsan Sarrafı', desc: `${GAMES.know.short} puanların %20 fazla.`, bonus: only('know', 0.2) },
  duelist: { icon: '⚔️', name: 'Düellocu', desc: `${GAMES.duel.short} galibiyetlerin %30 fazla puan.`, bonus: only('duel', 0.3) },
  buddy: { icon: '🤝', name: 'Yoldaş', desc: 'Başkasının görevine katılınca %50 fazla puan.', bonus: (_c, _p, _k, base, asPartner) => (asPartner ? share(base, 0.5) : 0) },
  underdog: {
    icon: '🌱',
    name: 'Geriden Gelen',
    desc: 'Puan tablosunda sonuncuyken aldığın puan %25 fazla.',
    bonus: (ctx, player, _k, base) =>
      Object.values(ctx.state.players).every((p) => p.status !== 'active' || p.score >= player.score) ? share(base, 0.25) : 0,
  },
  starter: {
    icon: '🎁',
    name: 'Hoş Geldin Paketi',
    desc: 'Her oyun türünde aldığın ilk puana +5.',
    bonus: (_c, player, key) => (player.breakdown[key] ? 0 : 5),
  },
} satisfies Record<string, Perk>;

export type PerkId = keyof typeof PERKS;
export const isPerk = (v: string): v is PerkId => Object.hasOwn(PERKS, v);

export function perkBonus(ctx: Ctx, player: Player, key: ScoreKey, base: number, asPartner: boolean): number {
  if (!player.perk || base <= 0 || !isPerk(player.perk)) return 0;
  return (PERKS[player.perk] as Perk).bonus(ctx, player, key, base, asPartner);
}

/** İlk oyun başladıktan sonra seçilmiş avantaj değişmez; geç gelen bir kez seçebilir. */
export const perkLocked = (state: HostState, player: Player) => !!player.perk && state.timeline.some((e) => e.type === 'game_start');

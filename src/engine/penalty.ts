// Aralık cezaları: her oyunun doğal bir aralığı sonunda o aralığın en iyisi ve en kötüsü ceza alır.
// Puana dokunmaz; GM kapatabilir.
import { activePlayers, nameOf } from './helpers';
import type { Ctx } from './state';

export const PENALTY_MODES = { off: 'Kapalı', shot: 'Shot', confess: 'İtiraf', mix: 'Karışık' } as const;
export type PenaltyMode = keyof typeof PENALTY_MODES;
export const isPenaltyMode = (v: string): v is PenaltyMode => Object.hasOwn(PENALTY_MODES, v);

export interface Penalty {
  id: string;
  name: string;
  text: string;
  /** Aralığın en iyisi mi. */
  best: boolean;
}

/** Düelloda aralık: bu kadar maç. */
export const DUEL_INTERVAL = 3;

const SHOT = ['🥃 Bir shot! (içmiyorsan bir bardak su)'];
const CONFESS = [
  '🤫 İtiraf: en son söylediğin küçük yalanı anlat.',
  '🤫 İtiraf: telefonundaki en utanç verici aramayı söyle.',
  '🤫 İtiraf: bu gruptan birine hiç söylemediğin bir şeyi söyle.',
  '🤫 İtiraf: en son ne zaman ve neye ağladığını anlat.',
  '🤫 İtiraf: hiç kimseye anlatmadığın bir takıntını söyle.',
  '🤫 İtiraf: en saçma korkunu anlat.',
  '🤫 İtiraf: birine ayıp olmasın diye yaptığın en tuhaf şeyi anlat.',
  '🤫 İtiraf: gizlice severek dinlediğin bir şarkıyı söyle.',
];
const TASKS = [
  '🎭 Görev: bir sonraki tura kadar robot gibi konuş.',
  '🎭 Görev: sağındaki kişiye içten bir iltifat et.',
  '🎭 Görev: gruptan birinin taklidini yap.',
  '🎭 Görev: 10 saniye dans et.',
  '🎭 Görev: sevdiğin bir şarkının nakaratını söyle.',
];
const POOLS: Record<Exclude<PenaltyMode, 'off'>, string[][]> = { shot: [SHOT], confess: [CONFESS], mix: [SHOT, CONFESS, TASKS] };

const pick = <T>(ctx: Ctx, list: T[]) => list[Math.floor(ctx.rng() * list.length)]!;

/**
 * Puanı en yüksek ve en düşük birer kişiye ceza yazar (eşitlikte rastgele biri).
 * Herkes eşitse ayrım yoktur, ceza çıkmaz.
 */
export function penalizeExtremes(ctx: Ctx, scores: Record<string, number>): void {
  const mode = ctx.state.penaltyMode ?? 'mix';
  const ids = Object.keys(scores).filter((id) => ctx.state.players[id]?.status === 'active');
  if (mode === 'off' || !ids.length) return;
  const values = ids.map((id) => scores[id]!);
  const max = Math.max(...values);
  const min = Math.min(...values);
  if (max === min) return;
  ctx.state.penalties = [max, min].map((value, i) => {
    const id = pick(ctx, ids.filter((x) => scores[x] === value));
    return { id, name: nameOf(ctx.state, id), text: pick(ctx, pick(ctx, POOLS[mode])), best: i === 0 };
  });
}

/** Grup oyunu aralığı: son aralıktan beri kazanılan puanlara bakılır. */
export function settleInterval(ctx: Ctx, key: string): void {
  const game = ctx.state.game!;
  if (game.checked === key) return;
  game.checked = key;
  const mark = game.mark ?? {};
  penalizeExtremes(ctx, Object.fromEntries(activePlayers(ctx.state).map((p) => [p.id, (game.gained[p.id] ?? 0) - (mark[p.id] ?? 0)])));
  game.mark = { ...game.gained };
}

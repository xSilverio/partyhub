// Oyunlarda kaybedene ya da pas geçene verilen eğlencelik cezalar. Puana dokunmaz; GM kapatabilir.
import { nameOf } from './helpers';
import type { Ctx } from './state';

export const PENALTY_MODES = { off: 'Kapalı', shot: 'Shot', confess: 'İtiraf', mix: 'Karışık' } as const;
export type PenaltyMode = keyof typeof PENALTY_MODES;
export const isPenaltyMode = (v: string): v is PenaltyMode => Object.hasOwn(PENALTY_MODES, v);

export interface Penalty {
  id: string;
  name: string;
  text: string;
}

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

export function penaltyText(ctx: Ctx): string | null {
  const mode = ctx.state.penaltyMode ?? 'mix';
  return mode === 'off' ? null : pick(ctx, pick(ctx, POOLS[mode]));
}

/** Aynı hamlede verilen cezalar birlikte gösterilir; yeni hamle öncekilerin yerini alır. */
const current = new WeakMap<Ctx, Penalty[]>();

export function penalize(ctx: Ctx, ids: string[]): void {
  for (const id of ids) {
    const text = penaltyText(ctx);
    if (!text || ctx.state.players[id]?.status !== 'active') continue;
    let list = current.get(ctx);
    if (!list) current.set(ctx, (list = ctx.state.penalties = []));
    list.push({ id, name: nameOf(ctx.state, id), text });
  }
}

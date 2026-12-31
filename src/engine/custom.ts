// Bazen ya da GM isteyince soru havuzdan gelmez: oyuncular kendi aralarında belirler, puan çarpanını GM girer.
import { TIERS } from '../score';
import type { Question, QuestionGame, TodKind } from '../types';
import type { Ctx } from './state';
import type { Action } from './views';

export const CUSTOM_CHANCE = 0.25;

/** Oyuncuların belirleyeceği soru; `what` neyi belirledikleri ("soruyu"). */
export const askPlayers = (what: string): Question => ({
  text: `🗣️ Bu sefer ${what} oyuncular belirliyor! Aranızda tartışıp kararlaştırın, sonra puan çarpanını seçin.`,
  x: 0,
  source: 'players',
  custom: true,
});

/** `kind` yalnızca Doğruluk/Cesaret içindir. */
export const playersQuestion = (kind?: TodKind | null) => askPlayers(kind === 'dare' ? 'görevi' : kind === 'truth' ? 'soruyu' : '“Ben hiç…” cümlesini');

export async function drawOrAsk(ctx: Ctx, game: QuestionGame, kind?: TodKind): Promise<Question> {
  if (ctx.rng() < 1 - CUSTOM_CHANCE) return ctx.draw(game, kind);
  return playersQuestion(kind);
}

export const scoreAction = (): Action => ({
  command: 'act',
  title: 'Kararlaştırılan puan çarpanını gir',
  options: TIERS.map((t) => ({ value: String(t), label: `×${t}` })),
});

/** Çarpan girildikten sonra ekrandaki yönlendirme değişir. */
export const scored = (q: Question, x: number): Question => ({ ...q, x, text: '🗣️ Oyuncuların belirlediği soru' });

/** Geçerli bir kademe değilse null. */
export const parseScore = (value: string): number | null => TIERS.find((t) => String(t) === value) ?? null;

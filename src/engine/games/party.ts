// Zorluklu listeden soru seçimi ve takım kurulumu.
import { BASE_LIBRARY, type ListName } from '../../questions/library';
import { shuffle } from '../../questions/rng';
import type { Difficulty } from '../../types';
import { activePlayers, levelsOf } from '../helpers';
import type { Ctx, HostState } from '../state';

export interface Pick {
  text: string;
  level: Difficulty;
}

/** Seçili zorluklardan henüz çıkmamış bir satır; hepsi çıktıysa baştan başlar. */
export function pickLine(ctx: Ctx, name: ListName, used: string[]): Pick {
  const lists = ctx.lists?.(name) ?? BASE_LIBRARY[name];
  const all = levelsOf(ctx.state).map((level) => ({ level, lines: lists[level] }));
  let open = all.map((o) => ({ ...o, lines: o.lines.filter((l) => !used.includes(l)) })).filter((o) => o.lines.length);
  if (!open.length) {
    used.length = 0;
    open = all;
  }
  const chosen = open[Math.floor(ctx.rng() * open.length)]!;
  const text = chosen.lines[Math.floor(ctx.rng() * chosen.lines.length)]!;
  used.push(text);
  return { text, level: chosen.level };
}

export const TEAM_NAMES = ['🔴 Kırmızı', '🔵 Mavi'] as const;
export type Teams = [string[], string[]];

/** Ekrandaki takım skoru. */
export const teamScores = (score: [number, number], turn?: 0 | 1) =>
  TEAM_NAMES.map((name, i) => ({ name, score: score[i]!, ...(turn === undefined ? {} : { turn: turn === i }) }));

export function makeTeams(ctx: Ctx): Teams {
  const ids = shuffle(activePlayers(ctx.state).map((p) => p.id), ctx.rng);
  return [ids.filter((_, i) => i % 2 === 0), ids.filter((_, i) => i % 2 === 1)];
}

/** Ayrılanları çıkarır, sonradan katılanları küçük takıma ekler. */
export function syncTeams(state: HostState, teams: Teams): void {
  const active = activePlayers(state).map((p) => p.id);
  for (const i of [0, 1] as const) teams[i] = teams[i].filter((id) => active.includes(id));
  for (const id of active) if (!teams[0].includes(id) && !teams[1].includes(id)) teams[teams[0].length <= teams[1].length ? 0 : 1].push(id);
}

export const teamOf = (teams: Teams, id: string) => (teams[0].includes(id) ? 0 : teams[1].includes(id) ? 1 : -1);

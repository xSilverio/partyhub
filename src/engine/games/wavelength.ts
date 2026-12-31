// Aynı Dalga: takım arkadaşlarıyla aynı cevabı yazanlar puan alır.
import { MULTIPLIERS } from '../../score';
import { askPlayers, parseScore, scoreAction } from '../custom';
import type { GameModule } from '../engine';
import { activePlayers, give, isGm, log, nameOf } from '../helpers';
import type { Ctx, HostState } from '../state';
import { groupAnswers } from './match';
import { makeTeams, pickLine, syncTeams, TEAM_NAMES, teamOf, teamScores, type Pick, type Teams } from './party';

const MAX_ANSWER = 40;

interface Data {
  teams: Teams;
  score: [number, number];
  q: Pick;
  used: string[];
  /** Kategoriyi oyuncular belirledi; GM'in girdiği çarpan, girene kadar 0. */
  own?: number;
  /** Sıradaki kategoriyi oyuncular belirleyecek. */
  ask?: boolean;
  /** 'check': eşleşmeler görünür, GM düzeltebilir. */
  phase: 'score' | 'write' | 'check' | 'reveal';
  answers: Record<string, string>;
  groups: [string[][], string[][]];
  /** GM'in birleştirmek için seçtiği grup: "takım:sıra". */
  picked: string | null;
}

const xOf = (data: Data) => data.own || MULTIPLIERS[data.q.level];

function check(ctx: Ctx, data: Data) {
  data.picked = null;
  data.groups = [0, 1].map((t) => groupAnswers(data.teams[t]!.filter((id) => data.answers[id]).map((id): [string, string] => [id, data.answers[id]!]))) as Data['groups'];
  data.phase = 'check';
  // Düzeltilecek bir şey yoksa doğrudan puanlanır.
  if (data.groups.every((g) => g.length < 2 && g.every((x) => x.length < 2))) reveal(ctx, data);
}

function reveal(ctx: Ctx, data: Data) {
  data.phase = 'reveal';
  for (const t of [0, 1] as const) {
    for (const group of data.groups[t]) {
      if (group.length < 2) continue;
      data.score[t] += group.length;
      for (const id of group) give(ctx, id, 'wavelength', xOf(data));
    }
  }
  const matched = data.groups.flat().filter((g) => g.length > 1);
  if (matched.length) log(ctx, 'wavelength', `“${data.q.text}” → ${matched.map((g) => `${data.answers[g[0]!]} (${g.map((id) => nameOf(ctx.state, id)).join(', ')})`).join('; ')}`);
}

const allWrote = (ctx: Ctx, data: Data) => activePlayers(ctx.state).every((p) => data.answers[p.id]);

function lines(state: HostState, data: Data) {
  return [0, 1].flatMap((t) =>
    data.groups[t]!.map((g) => ({
      label: `${TEAM_NAMES[t]!.split(' ')[0]} ${[...new Set(g.map((id) => data.answers[id]!))].join(' = ')}`,
      names: g.map((id) => nameOf(state, id)),
      win: g.length > 1,
    })),
  );
}

/** Dörtten az kişiyle iki takım tek kişilik taraf bırakır: herkes tek takım olur. */
function teamsFor(ctx: Ctx, teams: Teams): Teams {
  syncTeams(ctx.state, teams);
  if (activePlayers(ctx.state).length < 4) return [[...teams[0], ...teams[1]], []];
  return teams[0].length && teams[1].length ? teams : makeTeams(ctx);
}

function round(ctx: Ctx, data: Data) {
  data.teams = teamsFor(ctx, data.teams);
  Object.assign(data, { q: pickLine(ctx, 'wave', data.used), phase: 'write', answers: {}, groups: [[], []], picked: null, own: undefined, ask: false });
}

/** Kategoriyi oyuncular belirliyor, GM çarpanı girecek. */
function askNow(ctx: Ctx, data: Data) {
  data.teams = teamsFor(ctx, data.teams);
  Object.assign(data, { q: { text: askPlayers('kategoriyi').text, level: 'soft' }, phase: 'score', answers: {}, groups: [[], []], picked: null, own: 0, ask: false });
}

export const wavelength: GameModule<Data> = {
  async start(ctx) {
    const used: string[] = [];
    return { teams: teamsFor(ctx, makeTeams(ctx)), score: [0, 0], q: pickLine(ctx, 'wave', used), used, phase: 'write', answers: {}, groups: [[], []], picked: null };
  },
  act(ctx, data, id, value) {
    if (data.phase === 'score') {
      const x = parseScore(value);
      if (isGm(ctx.state, id) && x !== null) Object.assign(data, { own: x, q: { ...data.q, text: '🗣️ Oyuncuların belirlediği kategori' }, phase: 'write' });
      return;
    }
    if (data.phase === 'write') {
      const answer = value.slice(0, MAX_ANSWER);
      if (!answer || teamOf(data.teams, id) < 0) return;
      data.answers[id] = answer;
      if (allWrote(ctx, data)) check(ctx, data);
      return;
    }
    if (data.phase !== 'check' || !isGm(ctx.state, id)) return;
    if (value === 'ok') return reveal(ctx, data);
    const [t, i] = value.split(':').map(Number) as [number, number];
    const groups = data.groups[t];
    if (!groups?.[i]) return;
    if (data.picked === value) {
      // Aynı gruba ikinci dokunuş: yanlış eşleşmeyi ayır.
      groups.splice(i, 1, ...groups[i]!.map((x) => [x]));
      data.picked = null;
    } else if (data.picked?.startsWith(`${t}:`)) {
      const j = Number(data.picked.split(':')[1]);
      groups[j]!.push(...groups[i]!);
      groups.splice(i, 1);
      data.picked = null;
    } else data.picked = value;
  },
  async next(ctx, data, id) {
    if (!isGm(ctx.state, id)) return true;
    if (data.phase === 'write') check(ctx, data);
    else if (data.phase === 'check') reveal(ctx, data);
    else {
      // Oyuncu kategorisi atlanırsa yerine havuzdan gelir.
      if (data.phase === 'reveal') ctx.state.game!.round++;
      if (data.ask) askNow(ctx, data);
      else round(ctx, data);
    }
    return true;
  },
  askState: (_s, data) =>
    data.phase === 'score' || (data.phase === 'write' && data.own) ? 'asking' : data.ask ? 'queued' : 'open',
  askPlayers(ctx, data) {
    if (data.phase === 'check') return void (data.ask = !data.ask); // eşleşmeler puanlansın
    if (data.phase === 'reveal') ctx.state.game!.round++;
    askNow(ctx, data);
  },
  auto: (data) => data.phase === 'reveal',
  gone(ctx, data, id) {
    delete data.answers[id];
    syncTeams(ctx.state, data.teams);
    if (data.phase === 'write') {
      if (allWrote(ctx, data)) check(ctx, data);
    } else if (data.phase === 'check') {
      data.groups = data.groups.map((t) => t.map((g) => g.filter((x) => x !== id)).filter((g) => g.length)) as Data['groups'];
      data.picked = null;
    }
  },
  // Aralık: 3 kategori.
  checkpoint: (_s, data, round) => data.phase === 'reveal' && round % 3 === 0,
  pub(state, data) {
    const players = activePlayers(state);
    const score = `${TEAM_NAMES[0]} ${data.score[0]} – ${data.score[1]} ${TEAM_NAMES[1]}`;
    return {
      phase: data.phase,
      title: `〰️ ${data.q.text}`,
      focus: data.q.text,
      teams: teamScores(data.score),
      prompt: score,
      x: data.phase === 'score' ? undefined : xOf(data),
      progress: data.phase === 'write' ? { done: players.filter((p) => data.answers[p.id]).length, total: players.length } : undefined,
      answered: data.phase === 'write' ? players.filter((p) => data.answers[p.id]).map((p) => p.id) : undefined,
      reveal:
        data.phase === 'write' || data.phase === 'score'
          ? { title: 'Takımlar', lines: [0, 1].map((t) => ({ label: `${TEAM_NAMES[t]} takım`, names: data.teams[t]!.map((id) => nameOf(state, id)) })) }
          : { title: data.phase === 'check' ? 'Eşleşmeler (GM kontrol ediyor)' : 'Aynı dalgada olanlar', lines: lines(state, data) },
    };
  },
  priv(state, data, id) {
    if (data.phase === 'score') return isGm(state, id) ? { action: scoreAction() } : {};
    const team = teamOf(data.teams, id);
    if (data.phase === 'write') {
      if (team < 0) return {};
      return {
        team: TEAM_NAMES[team as 0 | 1],
        info: [`${TEAM_NAMES[team as 0 | 1]} takımdasın.`, ...(data.answers[id] ? [`Cevabın: “${data.answers[id]}”`] : [])],
        action: { command: 'act', title: 'Takımın ne yazar? Aynısını yaz', options: [], input: { placeholder: 'Cevabın', max: MAX_ANSWER } },
      };
    }
    if (data.phase !== 'check' || !isGm(state, id)) return {};
    const options = [0, 1].flatMap((t) =>
      data.groups[t]!.map((g, i) => ({
        value: `${t}:${i}`,
        label: `${TEAM_NAMES[t]!.split(' ')[0]} ${[...new Set(g.map((x) => data.answers[x]!))].join(' = ')} (${g.length})`,
      })),
    );
    return {
      info: ['Aynı anlama gelen iki cevaba sırayla dokun: birleşir. Aynı gruba iki kez dokun: ayrılır.'],
      action: { command: 'act', title: 'Eşleşmeleri kontrol et', options: [...options, { value: 'ok', label: 'Onayla', icon: '✅' }], selected: data.picked ?? undefined },
    };
  },
};

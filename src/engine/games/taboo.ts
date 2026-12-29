// Tabu: anlatan ve rakip takım kartı görür; takım arkadaşları yüksek sesle tahmin eder.
import { GAMES } from '../../games';
import { MULTIPLIERS } from '../../score';
import type { GameModule } from '../engine';
import { activePlayers, give, isGm, log, nameOf } from '../helpers';
import { timeOf } from '../times';
import type { Ctx, HostState } from '../state';
import { makeTeams, pickLine, syncTeams, TEAM_NAMES, teamOf, teamScores, type Pick, type Teams } from './party';

interface Data {
  teams: Teams;
  score: [number, number];
  /** Sıradaki takım ve takım içinde anlatma sırası. */
  turn: 0 | 1;
  turns: [number, number];
  describer: string;
  phase: 'ready' | 'play' | 'result';
  deadline: number;
  card: Pick | null;
  /** Kart sayacı: eski karta basılan düğme yok sayılır. */
  n: number;
  used: string[];
  hits: string[];
  missed: number;
}

function setTurn(ctx: Ctx, data: Data, team: 0 | 1) {
  syncTeams(ctx.state, data.teams);
  // Tahmin edecek arkadaşı olmayan (tek kişilik ya da boş) takım, diğeri kalabalıksa atlanır.
  const other = team === 0 ? 1 : 0;
  const side = data.teams[team].length < 2 && data.teams[other].length > data.teams[team].length ? other : team;
  const list = data.teams[side];
  Object.assign(data, { turn: side, describer: list[data.turns[side]++ % list.length] ?? '', phase: 'ready', deadline: 0, card: null, hits: [], missed: 0 });
}

function draw(ctx: Ctx, data: Data) {
  data.card = pickLine(ctx, 'taboo', data.used);
  data.n++;
}

function finish(ctx: Ctx, data: Data) {
  data.phase = 'result';
  data.deadline = 0;
  log(ctx, 'taboo', `${GAMES.taboo.short}: ${TEAM_NAMES[data.turn]} takım ${data.hits.length} kelime bildi (anlatan ${nameOf(ctx.state, data.describer)}).`, data.hits.length >= 5);
}

const names = (state: HostState, ids: string[]) => ids.map((id) => nameOf(state, id));

export const taboo: GameModule<Data> = {
  async start(ctx) {
    const data: Data = { teams: makeTeams(ctx), score: [0, 0], turn: 0, turns: [0, 0], describer: '', phase: 'ready', deadline: 0, card: null, n: 0, used: [], hits: [], missed: 0 };
    setTurn(ctx, data, 0);
    return data;
  },
  act(ctx, data, id, value) {
    if (data.phase === 'ready') {
      if (id !== data.describer || value !== 'start') return;
      data.phase = 'play';
      data.deadline = ctx.now + timeOf(ctx.state, 'taboo') * 1000;
      return draw(ctx, data);
    }
    if (data.phase !== 'play' || ctx.now >= data.deadline) return;
    const [verb, n] = value.split(':');
    if (Number(n) !== data.n) return;
    const describing = id === data.describer;
    const rival = teamOf(data.teams, id) === (data.turn === 0 ? 1 : 0);
    if (verb === 'ok' && describing) {
      data.hits.push(data.card!.text.split('|')[0]!);
      data.score[data.turn]++;
      for (const member of data.teams[data.turn]) give(ctx, member, 'taboo', MULTIPLIERS[data.card!.level]);
    } else if (verb === 'pass' && describing) data.missed++;
    else if (verb === 'taboo' && rival) data.missed++;
    else return;
    draw(ctx, data);
  },
  async next(ctx, data, id) {
    if (!isGm(ctx.state, id)) return true;
    if (data.phase === 'play') finish(ctx, data);
    else {
      // 'ready' aşamasında geçmek aynı takımın sıradaki oyuncusunu seçer.
      setTurn(ctx, data, data.phase === 'ready' ? data.turn : data.turn === 0 ? 1 : 0);
      ctx.state.game!.round++;
    }
    return true;
  },
  tick(ctx, data) {
    if (data.phase === 'play' && ctx.now >= data.deadline) finish(ctx, data);
  },
  delay(data, ms) {
    if (data.deadline) data.deadline += ms;
  },
  auto: (data) => data.phase === 'result',
  gone(ctx, data, id) {
    syncTeams(ctx.state, data.teams);
    if (id === data.describer && data.phase !== 'result' && activePlayers(ctx.state).length) setTurn(ctx, data, data.turn);
  },
  // Aralık: iki takımın da anlattığı iki tur.
  checkpoint: (_s, data, round) => data.phase === 'result' && round % 2 === 0,
  pub(state, data) {
    const team = TEAM_NAMES[data.turn];
    const score = `${TEAM_NAMES[0]} ${data.score[0]} – ${data.score[1]} ${TEAM_NAMES[1]}`;
    const who = nameOf(state, data.describer);
    const roster = [0, 1].map((i) => ({ label: `${TEAM_NAMES[i]} takım`, names: names(state, data.teams[i]!), win: i === data.turn }));
    return {
      phase: data.phase,
      activeId: data.describer,
      crew: data.teams[data.turn].filter((id) => id !== data.describer),
      title: data.phase === 'result' ? `${team} takım ${data.hits.length} kelime bildi` : `🤐 ${who} anlatıyor (${team})`,
      prompt: data.phase === 'ready' ? `${who} hazır olunca başlatacak. ${score}` : score,
      teams: teamScores(data.score, data.turn),
      deadline: data.deadline || undefined,
      reveal:
        data.phase === 'ready'
          ? { title: 'Takımlar', lines: roster }
          : data.phase === 'result'
            ? { title: 'Tur sonucu', lines: [{ label: '✅ Bilinen', names: data.hits, win: true }, { label: '⏭️ Kaçan', names: [String(data.missed)] }] }
            : undefined,
    };
  },
  priv(state, data, id) {
    const side = teamOf(data.teams, id);
    const rival = side === (data.turn === 0 ? 1 : 0);
    const team = side < 0 ? undefined : TEAM_NAMES[side as 0 | 1];
    if (data.phase === 'ready') {
      return id === data.describer
        ? { team, action: { command: 'act', title: 'Sıra sende: kelimeyi anlat, yasaklıları söyleme', options: [{ value: 'start', label: 'Başla', icon: '▶️' }] } }
        : { team, info: [rival ? 'Rakip anlatırken yasaklı kelimeleri sen de göreceksin.' : 'Takım arkadaşın anlatacak: yüksek sesle tahmin et.'] };
    }
    if (data.phase !== 'play' || !data.card) return { team };
    if (id !== data.describer && !rival) return { team, info: ['Yüksek sesle tahmin et! 📣'] };
    const [word, ...banned] = data.card.text.split('|');
    return {
      team,
      card: { word: word!, banned, level: data.card.level, telling: id === data.describer },
      info: [`🎯 ${word}`, `🚫 ${banned.join(' · ')}`],
      action: {
        command: 'act',
        title: id === data.describer ? 'Takımın bildi mi?' : 'Yasaklı kelime söylenirse bas',
        options:
          id === data.describer
            ? [{ value: `pass:${data.n}`, label: 'Pas', icon: '⏭️' }, { value: `ok:${data.n}`, label: 'Bildi', icon: '✅' }]
            : [{ value: `taboo:${data.n}`, label: 'Yasak!', icon: '✖️' }],
      },
    };
  },
};

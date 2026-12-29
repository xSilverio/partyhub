// Vampir Köylü: karartmasız gece, sabit süre, herkes için aynı görünen (sahte) seçimler.
import { shuffle } from '../../questions/rng';
import type { GameModule } from '../engine';
import { activePlayers, give, isGm, log, nameOf } from '../helpers';
import { timeOf } from '../times';
import type { Ctx, HostState } from '../state';

export type Role = 'vampire' | 'seer' | 'judge' | 'mayor' | 'villager';
export type Phase = 'roles' | 'night' | 'dawn' | 'day' | 'vote' | 'verdict' | 'end';

export const ROLE_INFO: Record<Role, { name: string; desc: string }> = {
  vampire: { name: '🧛 Vampir', desc: 'Geceleri bir kurban seç. Sayınız köylülere eşitlenince kazanırsınız.' },
  seer: { name: '🔭 Kâhin', desc: 'Geceleri seçtiğin kişinin vampir olup olmadığını öğrenirsin.' },
  judge: { name: '⚖️ Yargıç', desc: 'Oyunda bir kez, infaz kararını gizlice bozabilirsin.' },
  mayor: { name: '🎩 Muhtar', desc: 'Gündüz oylamasında oyun iki sayılır.' },
  villager: { name: '🧑‍🌾 Köylü', desc: 'Özel gücün yok. Vampirleri konuşarak bul.' },
};

export const DURATIONS: Record<Exclude<Phase, 'end'>, number> = {
  roles: 15000,
  night: 30000,
  dawn: 8000,
  day: 90000,
  vote: 30000,
  verdict: 10000,
};

export interface VampireData {
  roles: Record<string, Role>;
  alive: string[];
  phase: Phase;
  deadline: number;
  picks: Record<string, string>;
  seen: Record<string, string[]>;
  judgeUsed: boolean;
  candidate: string | null;
  news: string;
  winner: 'vampire' | 'village' | null;
}

/**
 * Oyuncu sayısına göre roller: her 4 kişiye 1 vampir (en az 1), Gözlemci 2, Yargıç 4,
 * Muhtar 5 kişiden itibaren; kalanlar Köylü.
 */
export function roleDeck(n: number): Role[] {
  const deck: Role[] = Array<Role>(Math.max(1, Math.floor(n / 4))).fill('vampire');
  if (n >= 2) deck.push('seer');
  if (n >= 4) deck.push('judge');
  if (n >= 5) deck.push('mayor');
  while (deck.length < n) deck.push('villager');
  return deck.slice(0, n);
}

/** "2 🧛 Vampir · 1 🔭 Kâhin": yalnızca sayılar, kimin ne olduğu değil. */
function composition(roles: Record<string, Role>): string {
  const all = Object.values(roles);
  return (Object.keys(ROLE_INFO) as Role[])
    .map((r) => [all.filter((x) => x === r).length, ROLE_INFO[r].name] as const)
    .filter(([count]) => count)
    // Sayı, simge ve ad satır sonunda birbirinden kopmasın.
    .map(([count, name]) => `${count} ${name}`.replaceAll(' ', '\u00a0'))
    .join(' · ');
}

export function dealRoles(ids: string[], rng: () => number): Record<string, Role> {
  const deck = roleDeck(ids.length);
  const order = shuffle(ids, rng);
  return Object.fromEntries(order.map((id, i) => [id, deck[i]!]));
}

function enter(ctx: Ctx, d: VampireData, phase: Exclude<Phase, 'end'>) {
  d.phase = phase;
  d.deadline = ctx.now + (phase === 'day' ? timeOf(ctx.state, 'day') * 1000 : DURATIONS[phase]);
  d.picks = {};
}

function checkWin(ctx: Ctx, d: VampireData): boolean {
  const v = d.alive.filter((id) => d.roles[id] === 'vampire').length;
  const winner = v === 0 ? 'village' : v >= d.alive.length - v ? 'vampire' : null;
  if (!winner) return false;
  d.winner = winner;
  d.phase = 'end';
  d.deadline = 0;
  d.picks = {};
  for (const [id, role] of Object.entries(d.roles)) {
    if ((role === 'vampire') === (winner === 'vampire')) give(ctx, id, 'vampire');
  }
  const vamps = Object.keys(d.roles).filter((id) => d.roles[id] === 'vampire').map((id) => nameOf(ctx.state, id));
  log(ctx, 'vampire', `${winner === 'vampire' ? 'Vampirler' : 'Köylüler'} kazandı! Vampirler: ${vamps.join(', ')}.`, true);
  return true;
}

function kill(d: VampireData, id: string) {
  d.alive = d.alive.filter((x) => x !== id);
}

/** En çok ağırlıklı oyu alan; eşitlikte tüm adaylar. */
function top(picks: [string, number][]): string[] {
  const sum = new Map<string, number>();
  for (const [target, w] of picks) sum.set(target, (sum.get(target) ?? 0) + w);
  const max = Math.max(0, ...sum.values());
  return [...sum].filter(([, n]) => n === max).map(([id]) => id);
}

function resolveNight(ctx: Ctx, d: VampireData) {
  for (const id of d.alive) {
    const target = d.picks[id];
    if (d.roles[id] === 'seer' && target) {
      (d.seen[id] ??= []).push(`${nameOf(ctx.state, target)}: ${d.roles[target] === 'vampire' ? 'VAMPİR 🧛' : 'vampir değil'}`);
    }
  }
  const bites = d.alive
    .filter((id) => d.roles[id] === 'vampire')
    .map((id) => d.picks[id])
    .filter((t): t is string => !!t && d.alive.includes(t) && d.roles[t] !== 'vampire')
    .map((t): [string, number] => [t, 1]);
  const victims = top(bites);
  const victim = victims[Math.floor(ctx.rng() * victims.length)];
  if (victim) kill(d, victim);
  d.news = victim ? `Gece ${nameOf(ctx.state, victim)} öldürüldü.` : 'Gece kimse ölmedi.';
  log(ctx, 'vampire', d.news, !!victim);
}

function resolveVote(ctx: Ctx, d: VampireData) {
  const votes = d.alive
    .filter((id) => d.picks[id])
    .map((id): [string, number] => [d.picks[id]!, d.roles[id] === 'mayor' ? 2 : 1]);
  const leaders = top(votes);
  d.candidate = leaders.length === 1 && leaders[0] !== 'skip' && d.alive.includes(leaders[0]!) ? leaders[0]! : null;
}

function advance(ctx: Ctx, d: VampireData) {
  switch (d.phase) {
    case 'roles':
      d.news = '';
      return enter(ctx, d, 'night');
    case 'night':
      resolveNight(ctx, d);
      if (!checkWin(ctx, d)) enter(ctx, d, 'dawn');
      return;
    case 'dawn':
      return enter(ctx, d, 'day');
    case 'day':
      return enter(ctx, d, 'vote');
    case 'vote':
      resolveVote(ctx, d);
      if (d.candidate) return enter(ctx, d, 'verdict');
      d.news = 'Oylamada karar çıkmadı.';
      log(ctx, 'vampire', d.news);
      ctx.state.game!.round++;
      return enter(ctx, d, 'night');
    case 'verdict': {
      const judge = d.alive.find((id) => d.roles[id] === 'judge');
      const vetoed = !d.judgeUsed && !!judge && d.picks[judge] === 'veto';
      const who = nameOf(ctx.state, d.candidate!);
      if (vetoed) d.judgeUsed = true;
      else kill(d, d.candidate!);
      d.news = vetoed ? `Yargıç ${who} hakkındaki kararı bozdu!` : `Köy infaz etti: ${who}.`;
      log(ctx, 'vampire', d.news, true);
      d.candidate = null;
      if (!checkWin(ctx, d)) {
        ctx.state.game!.round++;
        enter(ctx, d, 'night');
      }
    }
  }
}

const TITLES: Record<Phase, string> = {
  roles: '🎭 Roller dağıtıldı',
  night: '🌙 Gece',
  dawn: '🌅 Sabah',
  day: '☀️ Tartışma',
  vote: '🗳️ Oylama',
  verdict: '⚖️ Karar anı',
  end: '🏁 Oyun bitti',
};

export const vampire: GameModule<VampireData> = {
  async start(ctx) {
    const ids = activePlayers(ctx.state).map((p) => p.id);
    const data: VampireData = {
      roles: dealRoles(ids, ctx.rng), alive: ids, phase: 'roles', deadline: ctx.now + DURATIONS.roles,
      picks: {}, seen: {}, judgeUsed: false, candidate: null, news: '', winner: null,
    };
    return data;
  },
  act(ctx, d, id, value) {
    if (!d.alive.includes(id)) return;
    if (d.phase === 'night' && d.alive.includes(value) && value !== id) d.picks[id] = value;
    if (d.phase === 'vote' && value !== id && (value === 'skip' || d.alive.includes(value))) {
      d.picks[id] = value;
      if (d.alive.every((x) => d.picks[x])) advance(ctx, d);
    }
    // Karar penceresi herkeste görünür; yalnızca Yargıç'ınki sayılır ve süre hep tamamlanır.
    if (d.phase === 'verdict' && (value === 'approve' || value === 'veto')) d.picks[id] = value;
  },
  async next(ctx, d, id) {
    if (!isGm(ctx.state, id)) return true;
    if (d.phase === 'end') return false;
    // Gece ve karar süresi sabittir; GM kısaltamaz.
    if (d.phase !== 'night' && d.phase !== 'verdict') advance(ctx, d);
    return true;
  },
  tick(ctx, d) {
    if (d.phase !== 'end' && ctx.now >= d.deadline) advance(ctx, d);
  },
  delay(d, ms) {
    if (d.deadline) d.deadline += ms;
  },
  gone(ctx, d, id) {
    if (!d.alive.includes(id) || d.phase === 'end') return;
    kill(d, id);
    delete d.picks[id];
    if (d.phase === 'night' || d.phase === 'vote') {
      for (const [voter, target] of Object.entries(d.picks)) if (target === id) delete d.picks[voter];
    }
    if (d.candidate === id) d.candidate = null;
    if (checkWin(ctx, d)) return;
    if (d.phase === 'vote' && d.alive.every((x) => d.picks[x])) advance(ctx, d);
    else if (d.phase === 'verdict' && !d.candidate) {
      d.news = 'Aday partiden ayrıldı.';
      ctx.state.game!.round++;
      enter(ctx, d, 'night');
    }
  },
  // Aralık: oyunun tamamı (kazanan ve kaybeden taraftan birer kişi).
  checkpoint: (_s, d) => d.phase === 'end',
  pub(state: HostState, d) {
    const name = (id: string) => nameOf(state, id);
    const prompt = {
      roles: `Telefonunda rolüne gizlice bak. Bu oyunda: ${composition(d.roles)}`,
      night: 'Herkes telefonundan birini seçsin. Süre dolana kadar bekleyin.',
      dawn: d.news,
      day: `${d.news} Şüphelileri tartışın.`,
      vote: 'Kimi infaz edeceksiniz?',
      verdict: `Aday: ${d.candidate ? name(d.candidate) : '?'}. Herkes telefonundan yanıtlasın.`,
      end: d.winner === 'vampire' ? 'Vampirler kazandı! 🧛' : 'Köylüler kazandı! 🎉',
    }[d.phase];
    return {
      phase: d.phase,
      title: TITLES[d.phase],
      prompt: d.phase === 'night' && d.news ? `${d.news} ${prompt}` : prompt,
      deadline: d.deadline || undefined,
      alive: d.alive,
      // Katılış sırasıyla: `roles` sırası dağıtımı ele verirdi.
      crew: activePlayers(state).filter((p) => d.roles[p.id]).map((p) => p.id),
      subjectId: d.phase === 'verdict' ? d.candidate ?? undefined : undefined,
      reveal:
        d.phase === 'end'
          ? {
              title: 'Roller',
              lines: Object.entries(d.roles).map(([id, role]) => ({
                label: name(id),
                names: [ROLE_INFO[role].name],
                win: (role === 'vampire') === (d.winner === 'vampire'),
              })),
            }
          : undefined,
    };
  },
  priv(state, d, id) {
    const role = d.roles[id];
    if (!role) return { info: ['Bu turu izliyorsun.'] };
    const info: string[] = [];
    if (role === 'vampire') {
      const mates = Object.keys(d.roles).filter((x) => x !== id && d.roles[x] === 'vampire');
      if (mates.length) info.push(`Diğer vampirler: ${mates.map((x) => nameOf(state, x)).join(', ')}`);
    }
    if (role === 'seer') info.push(...(d.seen[id] ?? []));
    if (role === 'judge') info.push(d.judgeUsed ? 'Veto hakkını kullandın.' : 'Veto hakkın duruyor.');
    const view = { role: { ...ROLE_INFO[role], info } };
    if (d.phase === 'end') return view;
    if (!d.alive.includes(id)) return { ...view, info: ['Öldün. Sessizce izle. 👻'] };

    const others = d.alive.filter((x) => x !== id).map((x) => ({ value: x, label: nameOf(state, x) }));
    const selected = d.picks[id];
    if (d.phase === 'night') return { ...view, action: { command: 'act', title: 'Birini seç', options: others, selected } };
    if (d.phase === 'vote') {
      return { ...view, action: { command: 'act', title: 'Oyunu ver', options: [...others, { value: 'skip', label: 'Pas' }], selected } };
    }
    if (d.phase === 'verdict') {
      return {
        ...view,
        action: { command: 'act', title: 'Karar uygulansın mı?', options: [{ value: 'approve', label: 'Onayla', icon: '👍' }, { value: 'veto', label: 'Boz', icon: '✋' }], selected },
      };
    }
    return view;
  },
};

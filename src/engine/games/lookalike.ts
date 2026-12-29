// Tıpkısının Aynısı: herkes karakterini kendine benzetir, sonra ayna turnuvası başlar.
// 5+ karakter: eleme (ilk 4) → iki yarı final → final. 4 karakter: eleme (ilk 2) → final. Daha azı: tek oylama.
import { isAvatar } from '../../avatar';
import { GAMES } from '../../games';
import type { GameModule } from '../engine';
import { activePlayers, give, isGm, log, nameOf } from '../helpers';
import { timeOf } from '../times';
import type { Ctx, HostState } from '../state';

type Stage = 'create' | 'single' | 'cut' | 'semi1' | 'semi2' | 'final';
const NAMES: Record<Stage, string> = { create: 'Benzet', single: 'Oylama', cut: 'Eleme', semi1: '1. yarı final', semi2: '2. yarı final', final: 'Final' };
/** GM süreyi keserse telefonlardaki yarım karakterler bu arada gelir. */
const GRACE_MS = 4000;
/** Puan çarpanları: elemeyi geçmek, yarı finali kazanmak, turnuvayı kazanmak. */
const PASS = 0.5, SEMI = 1, TITLE = 2;

interface Data {
  phase: 'create' | 'vote' | 'reveal';
  stage: Stage;
  plan: Stage[];
  deadline: number;
  /** Karakterini bitirenler. */
  ready: string[];
  /** Bu turda oylananlar. */
  rivals: string[];
  votes: Record<string, string>;
  /** Önceki turların oyları; eşitliği bozar. */
  total: Record<string, number>;
  /** Yarı final eşleşmeleri ve finale kalanlar. */
  pairs: string[][];
  finalists: string[];
  /** Turu geçenler (son turda kazananlar). */
  passed: string[];
}

const fresh = (): Data => ({ phase: 'create', stage: 'create', plan: ['create'], deadline: 0, ready: [], rivals: [], votes: {}, total: {}, pairs: [], finalists: [], passed: [] });
const entrants = (state: HostState) => activePlayers(state).filter((p) => p.avatar);
const isDuel = (data: Data) => data.stage !== 'single' && data.stage !== 'cut';
/** Kapışan iki kişi oy vermez; kalabalık turlarda herkes kendisi dışında birine verir. */
const voters = (state: HostState, data: Data) =>
  activePlayers(state).filter((p) => (isDuel(data) ? !data.rivals.includes(p.id) : data.rivals.some((r) => r !== p.id)));
const votesFor = (data: Data, id: string) => Object.keys(data.votes).filter((v) => data.votes[v] === id);
const planFor = (count: number): Stage[] =>
  count >= 5 ? ['create', 'cut', 'semi1', 'semi2', 'final'] : count === 4 ? ['create', 'cut', 'final'] : ['create', 'single'];
const isLast = (data: Data) => data.stage === data.plan.at(-1) && data.stage !== 'create';

/** Oya, eşitse önceki turların oyuna, o da eşitse kuraya göre sıralar. */
function ranked(ctx: Ctx, data: Data): string[] {
  const lot = new Map(data.rivals.map((id) => [id, ctx.rng()]));
  return [...data.rivals].sort((a, b) => votesFor(data, b).length - votesFor(data, a).length || (data.total[b] ?? 0) - (data.total[a] ?? 0) || lot.get(a)! - lot.get(b)!);
}

function settle(ctx: Ctx, data: Data) {
  const { state } = ctx;
  data.phase = 'reveal';
  const order = ranked(ctx, data);
  const top = order[0] ? votesFor(data, order[0]).length : 0;
  if (data.stage === 'cut') {
    data.passed = order.slice(0, data.plan.includes('semi1') ? 4 : 2);
    data.passed.forEach((id) => give(ctx, id, 'lookalike', PASS));
    // Birinci dördüncüyle, ikinci üçüncüyle kapışır.
    if (data.plan.includes('semi1')) data.pairs = [[0, 3], [1, 2]].map((pair) => pair.flatMap((i) => data.passed[i] ?? []));
    else data.finalists = data.passed;
  } else if (data.stage === 'semi1' || data.stage === 'semi2') {
    data.passed = order.slice(0, 1);
    data.passed.forEach((id) => give(ctx, id, 'lookalike', SEMI));
    data.finalists = [...data.finalists, ...data.passed];
  } else {
    // Final ve tek oylama: eşitlikte unvan paylaşılır; kimse oy vermediyse kazanan yoktur (rakipsiz kalan hariç).
    data.passed = top ? order.filter((id) => votesFor(data, id).length === top) : isDuel(data) && order.length === 1 ? order : [];
    data.passed.forEach((id) => give(ctx, id, 'lookalike', data.stage === 'final' ? TITLE : 1));
    const names = data.passed.map((id) => nameOf(state, id)).join(', ');
    if (names) log(ctx, 'lookalike', data.stage === 'final' ? `${GAMES.lookalike.short} şampiyonu: ${names} 🏆` : `Kendine en çok benzeyen: ${names} (${top} oy)`, true);
  }
  for (const id of data.rivals) data.total[id] = (data.total[id] ?? 0) + votesFor(data, id).length;
}

function openVote(ctx: Ctx, data: Data, stage: Stage) {
  const { state } = ctx;
  const here = (ids: string[]) => ids.filter((id) => state.players[id]?.status === 'active');
  data.stage = stage;
  data.rivals = here(stage === 'semi1' ? data.pairs[0] ?? [] : stage === 'semi2' ? data.pairs[1] ?? [] : stage === 'final' ? data.finalists : entrants(state).map((p) => p.id));
  Object.assign(data, { phase: 'vote', deadline: 0, votes: {}, passed: [] });
  if (data.rivals.length < 2 || !voters(state, data).length) settle(ctx, data);
}

/** Karakter süresi biter; en az iki karakter yoksa beklenir. */
function begin(ctx: Ctx, data: Data): boolean {
  const count = entrants(ctx.state).length;
  data.deadline = 0;
  if (count < 2) return false;
  data.plan = planFor(count);
  openVote(ctx, data, data.plan[1]!);
  return true;
}

const allReady = (ctx: Ctx, data: Data) => activePlayers(ctx.state).every((p) => p.avatar && data.ready.includes(p.id));
const allVoted = (ctx: Ctx, data: Data) => voters(ctx.state, data).every((p) => data.votes[p.id]);

export const lookalike: GameModule<Data> = {
  async start(ctx) {
    return { ...fresh(), deadline: ctx.now + timeOf(ctx.state, 'lookalike') * 1000 };
  },
  act(ctx, data, id, value) {
    if (data.phase === 'create') {
      const p = ctx.state.players[id];
      if (!p || p.status !== 'active') return;
      data.ready = data.ready.filter((x) => x !== id);
      if (!isAvatar(value)) return; // "edit": karakterine geri döner
      p.avatar = value;
      data.ready.push(id);
      if (allReady(ctx, data)) begin(ctx, data);
      return;
    }
    if (data.phase !== 'vote' || value === id || !data.rivals.includes(value) || !voters(ctx.state, data).some((p) => p.id === id)) return;
    data.votes[id] = value;
    if (allVoted(ctx, data)) settle(ctx, data);
  },
  async next(ctx, data, id) {
    if (!isGm(ctx.state, id)) return true;
    if (data.phase === 'create') {
      if (data.deadline > ctx.now + GRACE_MS) data.deadline = ctx.now + GRACE_MS;
      else return begin(ctx, data);
      return true;
    }
    if (data.phase === 'vote') {
      settle(ctx, data);
      return true;
    }
    if (isLast(data)) return false;
    ctx.state.game!.round++;
    openVote(ctx, data, data.plan[data.plan.indexOf(data.stage) + 1]!);
    return true;
  },
  tick(ctx, data) {
    if (data.phase === 'create' && data.deadline && ctx.now >= data.deadline) begin(ctx, data);
  },
  delay(data, ms) {
    if (data.deadline) data.deadline += ms;
  },
  auto: (data) => data.phase === 'reveal',
  gone(ctx, data, id) {
    data.ready = data.ready.filter((x) => x !== id);
    if (data.phase === 'create') {
      if (data.ready.length && allReady(ctx, data)) begin(ctx, data);
      return;
    }
    if (data.phase !== 'vote') return;
    data.rivals = data.rivals.filter((x) => x !== id);
    delete data.votes[id];
    for (const [voter, target] of Object.entries(data.votes)) if (target === id) delete data.votes[voter];
    if (data.rivals.length < 2 || allVoted(ctx, data)) settle(ctx, data);
  },
  // Aralık: turnuvanın tamamı.
  checkpoint: (_s, data) => data.phase === 'reveal' && isLast(data),
  pub(state, data) {
    const plan = data.phase === 'create' ? planFor(Math.max(activePlayers(state).length, 2)) : data.plan;
    const base = { phase: data.phase, title: NAMES[data.stage], steps: { names: plan.map((s) => NAMES[s]), at: plan.indexOf(data.stage) } };
    if (data.phase === 'create') {
      const all = activePlayers(state);
      return {
        ...base,
        title: 'Karakterini kendine benzet',
        prompt: data.deadline || entrants(state).length > 1 ? 'Karakterini kendine benzet!' : 'Turnuva için en az iki karakter gerekli.',
        deadline: data.deadline || undefined,
        answered: data.ready,
        progress: { done: data.ready.length, total: all.length },
      };
    }
    const able = voters(state, data), voted = able.filter((p) => data.votes[p.id]).map((p) => p.id);
    const line = (id: string) => ({ label: `${nameOf(state, id)} · ${votesFor(data, id).length} oy`, names: votesFor(data, id).map((v) => nameOf(state, v)), win: data.passed.includes(id) });
    const rows = [...data.rivals].sort((a, b) => Number(data.passed.includes(b)) - Number(data.passed.includes(a)) || votesFor(data, b).length - votesFor(data, a).length);
    const out = rows.filter((id) => !data.passed.includes(id));
    const open = data.phase === 'vote';
    return {
      ...base,
      rivals: data.rivals,
      prompt: isDuel(data) ? 'Hangisi daha çok benziyor?' : 'Kimin karakteri kendisine en çok benziyor?',
      progress: { done: voted.length, total: able.length },
      answered: open ? voted : undefined,
      reveal: open
        ? undefined
        : {
            title:
              data.stage === 'cut' ? (data.pairs.length ? 'Yarı finale kalanlar' : 'Finale kalanlar')
              : data.stage === 'final' ? (data.passed.length > 1 ? 'Şampiyonluk paylaşıldı 🏆' : 'Şampiyon 🏆')
              : data.stage === 'single' ? 'Aynadaki sonuçlar' : 'Finale çıkan',
            // Elemede kalanların oyu tek tek okunmaz.
            lines: data.stage === 'cut' && out.length ? [...data.passed.map(line), { label: 'Elenenler', names: out.map((id) => nameOf(state, id)) }] : rows.map(line),
          },
    };
  },
  priv(state, data, id) {
    if (data.phase === 'create') {
      return data.ready.includes(id) ? { action: { command: 'act', title: 'Karakterin hazır. Diğerleri bekleniyor.', options: [{ value: 'edit', label: 'Karakterime dön', icon: '✏️' }] } } : { info: ['Karakterini kendine benzet!'] };
    }
    if (data.phase !== 'vote') return {};
    if (!voters(state, data).some((p) => p.id === id)) return { info: [data.rivals.includes(id) ? 'Yarışıyorsun! Oylar geliyor 🤞' : 'Oylama sürüyor.'] };
    const options = data.rivals.filter((r) => r !== id).map((r) => ({ value: r, label: nameOf(state, r), avatar: state.players[r]?.avatar }));
    return { action: { command: 'act', title: isDuel(data) ? 'Hangisi daha çok benziyor?' : 'En çok kendine benzeyen kim?', options, selected: data.votes[id] } };
  },
};

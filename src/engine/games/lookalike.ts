// Tıpkısının Aynısı: partinin başında yapılan karakterler ayna turnuvasında yarışır; kendine en çok benzeyen kazanır.
// Komik mod (Tipe Bak!): herkes süreye karşı yalnızca bu oyun için bir karakter yapar; en çok güldüren kazanır.
// 5+ karakter: eleme (ilk 4) → iki yarı final → final. 4 karakter: eleme (ilk 2) → final. Daha azı: tek oylama.
import { isAvatar } from '../../avatar';
import { infoOf } from '../../games';
import type { GameModule } from '../engine';
import { activePlayers, give, isGm, log, nameOf } from '../helpers';
import { timeOf } from '../times';
import type { Ctx, HostState } from '../state';

type Stage = 'create' | 'single' | 'cut' | 'semi1' | 'semi2' | 'final';
const NAMES: Record<Stage, string> = { create: 'Hazırlık', single: 'Oylama', cut: 'Eleme', semi1: '1. yarı final', semi2: '2. yarı final', final: 'Final' };
/** GM süreyi keserse telefonlardaki yarım karakterler bu arada gelir. */
const GRACE_MS = 4000;
/** Puan çarpanları: elemeyi geçmek, yarı finali kazanmak, turnuvayı kazanmak. */
const PASS = 0.5, SEMI = 1, TITLE = 2;

interface Data {
  phase: 'create' | 'vote' | 'reveal';
  stage: Stage;
  plan: Stage[];
  deadline: number;
  /** Komik modda bu oyun için yapılan karakterler; asıl karakterlere dokunulmaz. */
  looks?: Record<string, string>;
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
const funny = (state: HostState) => state.game?.mode === 'funny';
const lookFor = (state: HostState, data: Data, id: string) => (funny(state) ? data.looks?.[id] : state.players[id]?.avatar);
const entrants = (state: HostState, data: Data) => activePlayers(state).filter((p) => lookFor(state, data, p.id));
const QUESTIONS = {
  same: { duel: 'Hangisi daha çok benziyor?', all: 'Kimin karakteri kendisine en çok benziyor?', best: 'Kendine en çok benzeyen', make: 'Karakterini oluştur!' },
  funny: { duel: 'Hangisi daha komik?', all: 'En komik karakter hangisi?', best: 'En komik karakter', make: 'En komik karakteri yap!' },
};
const words = (state: HostState) => QUESTIONS[funny(state) ? 'funny' : 'same'];
const isDuel = (data: Data) => data.stage !== 'single' && data.stage !== 'cut';
/** Kapışan iki kişi oy vermez; kalabalık turlarda herkes kendisi dışında birine verir. */
const voters = (state: HostState, data: Data) =>
  activePlayers(state).filter((p) => (isDuel(data) ? !data.rivals.includes(p.id) : data.rivals.some((r) => r !== p.id)));
const votesFor = (data: Data, id: string) => Object.keys(data.votes).filter((v) => data.votes[v] === id);
const planFor = (count: number): Stage[] =>
  count >= 5 ? ['cut', 'semi1', 'semi2', 'final'] : count === 4 ? ['cut', 'final'] : ['single'];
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
    if (names) log(ctx, 'lookalike', data.stage === 'final' ? `${infoOf('lookalike', state.game?.mode).short} şampiyonu: ${names} 🏆` : `${words(state).best}: ${names} (${top} oy)`, true);
  }
  for (const id of data.rivals) data.total[id] = (data.total[id] ?? 0) + votesFor(data, id).length;
}

function openVote(ctx: Ctx, data: Data, stage: Stage) {
  const { state } = ctx;
  const here = (ids: string[]) => ids.filter((id) => state.players[id]?.status === 'active');
  data.stage = stage;
  data.rivals = here(stage === 'semi1' ? data.pairs[0] ?? [] : stage === 'semi2' ? data.pairs[1] ?? [] : stage === 'final' ? data.finalists : entrants(state, data).map((p) => p.id));
  Object.assign(data, { phase: 'vote', deadline: 0, votes: {}, passed: [] });
  if (data.rivals.length < 2 || !voters(state, data).length) settle(ctx, data);
}

/** Turnuvayı açar; en az iki karakter yoksa beklenir. */
function begin(ctx: Ctx, data: Data): boolean {
  const count = entrants(ctx.state, data).length;
  data.deadline = 0;
  if (count < 2) return false;
  const [first] = (data.plan = planFor(count));
  openVote(ctx, data, first!);
  return true;
}

const allReady = (ctx: Ctx, data: Data) => activePlayers(ctx.state).every((p) => lookFor(ctx.state, data, p.id) && data.ready.includes(p.id));
const allVoted = (ctx: Ctx, data: Data) => voters(ctx.state, data).every((p) => data.votes[p.id]);

export const lookalike: GameModule<Data> = {
  async start(ctx) {
    const data = fresh(), { state } = ctx;
    if (funny(state)) data.looks = {};
    // Karakterler partinin başında yapıldı: hemen oylanır. Yalnızca iki karakter bile yoksa eksikler beklenir.
    else if (begin(ctx, data)) return data;
    else data.ready = entrants(state, data).map((p) => p.id);
    data.deadline = ctx.now + timeOf(state, 'lookalike') * 1000;
    return data;
  },
  act(ctx, data, id, value) {
    if (data.phase === 'create') {
      const p = ctx.state.players[id];
      if (!p || p.status !== 'active') return;
      data.ready = data.ready.filter((x) => x !== id);
      if (!isAvatar(value)) return; // "edit": karakterine geri döner
      if (funny(ctx.state)) (data.looks ??= {})[id] = value;
      else p.avatar = value;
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
    const say = words(state);
    const plan: Stage[] = data.phase === 'create' ? ['create', ...planFor(Math.max(activePlayers(state).length, 2))] : data.plan;
    const base = { phase: data.phase, title: NAMES[data.stage], steps: { names: plan.map((s) => NAMES[s]), at: plan.indexOf(data.stage) } };
    if (data.phase === 'create') {
      const all = activePlayers(state);
      return {
        ...base,
        title: say.make.slice(0, -1),
        prompt: data.deadline || entrants(state, data).length > 1 ? say.make : 'Turnuva için en az iki karakter gerekli.',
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
      looks: funny(state) ? Object.fromEntries(data.rivals.flatMap((id) => (data.looks?.[id] ? [[id, data.looks[id]]] : []))) : undefined,
      prompt: isDuel(data) ? say.duel : say.all,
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
    const say = words(state);
    if (data.phase === 'create') {
      const look = funny(state) ? data.looks?.[id] : undefined;
      return data.ready.includes(id) ? { look, action: { command: 'act', title: 'Karakterin hazır. Diğerleri bekleniyor.', options: [{ value: 'edit', label: 'Karakterime dön', icon: '✏️' }] } } : { look, info: [say.make] };
    }
    if (data.phase !== 'vote') return {};
    if (!voters(state, data).some((p) => p.id === id)) return { info: [data.rivals.includes(id) ? 'Yarışıyorsun! Oylar geliyor 🤞' : 'Oylama sürüyor.'] };
    const options = data.rivals.filter((r) => r !== id).map((r) => ({ value: r, label: nameOf(state, r), avatar: lookFor(state, data, r) }));
    return { action: { command: 'act', title: isDuel(data) ? say.duel : say.all, options, selected: data.votes[id] } };
  },
};

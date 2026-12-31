import type { Question, TodKind } from '../../types';
import { drawOrAsk, parseScore, playersQuestion, scoreAction, scored } from '../custom';
import type { GameModule } from '../engine';
import { activePlayers, bump, give, isGm, log, nameOf } from '../helpers';
import type { Ctx, HostState } from '../state';

interface Data {
  /** 'score': soruyu oyuncular belirliyor, GM çarpanı girecek. 'partner': GM ikinci oyuncuyu seçiyor. */
  phase: 'choose' | 'score' | 'partner' | 'perform' | 'result';
  partnerId?: string | null;
  /** Bu görevde yer almak istemeyenler. */
  declined?: string[];
  activeId: string;
  /** Sıra, katılış anına göre döner. */
  activeJoined: number;
  kind: TodKind | null;
  q: Question | null;
  done: boolean;
  /** Bu turun sorusunu oyuncular soracak. */
  ask?: boolean;
}

function turnAfter(ctx: Ctx, joinedAt: number): Data {
  const players = activePlayers(ctx.state);
  const p = players.find((x) => x.joinedAt > joinedAt) ?? players[0]!;
  return { phase: 'choose', activeId: p?.id ?? '', activeJoined: p?.joinedAt ?? 0, kind: null, q: null, done: false, partnerId: null, declined: [], ask: false };
}

/** Göreve eklenebilecek oyuncular. */
const candidates = (state: HostState, data: Data) => activePlayers(state).filter((p) => p.id !== data.activeId && !data.declined?.includes(p.id));

/** Seçilecek kimse kalmadıysa görev tek başına sürer. */
function askPartner(ctx: Ctx, data: Data) {
  data.partnerId = null;
  data.phase = data.q?.partner && candidates(ctx.state, data).length ? 'partner' : 'perform';
}

/** Eşin puanı: görevi yapanın yarısı. */
const PARTNER_SHARE = 0.5;

function finish(ctx: Ctx, data: Data, done: boolean) {
  data.phase = 'result';
  data.done = done;
  if (done) {
    give(ctx, data.activeId, 'truth_or_dare', data.q?.x);
    if (data.kind === 'dare') bump(ctx, data.activeId, 'dared');
    if (data.partnerId) give(ctx, data.partnerId, 'truth_or_dare', (data.q?.x ?? 1) * PARTNER_SHARE, true);
  }
  const what = data.kind === 'truth' ? 'Doğruluk' : 'Cesaret';
  const name = nameOf(ctx.state, data.activeId) + (data.partnerId ? ` & ${nameOf(ctx.state, data.partnerId)}` : '');
  log(ctx, 'truth_or_dare', `${name} ${done ? 'tamamladı' : 'pas geçti'} (${what}): “${data.q?.text}”`, done && data.kind === 'dare');
}

export const truthOrDare: GameModule<Data> = {
  async start(ctx) {
    return turnAfter(ctx, -1);
  },
  async act(ctx, data, id, value) {
    if (data.phase === 'score') {
      const x = parseScore(value);
      if (isGm(ctx.state, id) && x !== null) Object.assign(data, { q: scored(data.q!, x), phase: 'perform' });
      return;
    }
    if (data.phase === 'partner') {
      if (isGm(ctx.state, id) && candidates(ctx.state, data).some((p) => p.id === value)) {
        data.partnerId = value;
        data.phase = 'perform';
      }
      return;
    }
    if (data.phase === 'perform' && id === data.partnerId && value === 'decline') {
      (data.declined ??= []).push(id);
      askPartner(ctx, data);
      return;
    }
    if (id !== data.activeId) return;
    if (data.phase === 'choose' && (value === 'truth' || value === 'dare')) {
      data.kind = value;
      data.q = data.ask ? playersQuestion(value) : await drawOrAsk(ctx, 'truth_or_dare', value);
      if (data.q.custom) data.phase = 'score';
      else askPartner(ctx, data);
    } else if (data.phase === 'perform' && (value === 'done' || value === 'pass')) {
      finish(ctx, data, value === 'done');
    }
  },
  async next(ctx, data, id) {
    const allowed = isGm(ctx.state, id) || (id === data.activeId && data.phase === 'result');
    if (!allowed) return true;
    // Eş seçmeden geçmek görevi tek başına başlatır.
    if (data.phase === 'partner') {
      data.phase = 'perform';
      return true;
    }
    if (data.phase === 'perform') finish(ctx, data, false);
    Object.assign(data, turnAfter(ctx, data.activeJoined));
    ctx.state.game!.round++;
    return true;
  },
  askState: (_s, data) => (data.phase === 'choose' ? (data.ask ? 'queued' : 'open') : data.q?.custom && data.phase !== 'result' ? 'asking' : 'open'),
  askPlayers(ctx, data) {
    // Tür seçilmeden soru belli olmaz: seçilince oyuncular sorar.
    if (data.phase === 'choose') data.ask = !data.ask;
    else if (data.phase === 'result') {
      Object.assign(data, turnAfter(ctx, data.activeJoined), { ask: true });
      ctx.state.game!.round++;
    } else Object.assign(data, { q: playersQuestion(data.kind), phase: 'score', partnerId: null, declined: [] });
  },
  auto: (data) => data.phase === 'result',
  gone(ctx, data, id) {
    if (id === data.activeId) Object.assign(data, turnAfter(ctx, data.activeJoined));
    else if (data.phase === 'perform' && id === data.partnerId) askPartner(ctx, data);
    else if (data.phase === 'partner' && !candidates(ctx.state, data).some((p) => p.id !== id)) data.phase = 'perform';
  },
  // Aralık: herkesin bir kez oynadığı tur.
  checkpoint: (state, data, round) => data.phase === 'choose' && round > 1 && (round - 1) % activePlayers(state).length === 0,
  pub(state, data) {
    const name = nameOf(state, data.activeId);
    const who = data.partnerId ? `${name} & ${nameOf(state, data.partnerId)}` : name;
    return {
      phase: data.phase,
      activeId: data.activeId,
      crew: data.partnerId ? [data.partnerId] : undefined,
      title:
        data.phase === 'choose' ? `${name} seçiyor…`
        : data.phase === 'score' ? `${name} · ${data.kind === 'truth' ? '🗣️ Doğruluk' : '🔥 Cesaret'} · oyuncular belirliyor`
        : data.phase === 'partner' ? `${name} · 🔥 Cesaret · GM eşini seçiyor…`
        : data.phase === 'perform' ? `${who} · ${data.kind === 'truth' ? '🗣️ Doğruluk' : '🔥 Cesaret'}`
        : `${who} ${data.done ? 'tamamladı ✅' : 'pas geçti ⏭️'}`,
      kind: data.phase === 'choose' ? undefined : data.kind ?? undefined,
      prompt: data.q?.text,
      source: data.q?.source,
      x: data.q?.x || undefined,
    };
  },
  priv(state, data, id) {
    if (data.phase === 'score') return isGm(state, id) ? { action: scoreAction() } : {};
    if (data.phase === 'partner') {
      if (!isGm(state, id)) return {};
      return {
        action: {
          command: 'act',
          title: `${nameOf(state, data.activeId)} ile göreve kim katılsın?`,
          options: candidates(state, data).map((p) => ({ value: p.id, label: p.name })),
        },
      };
    }
    if (data.phase === 'perform' && id === data.partnerId) {
      return {
        info: [`Bu görevde sen de varsın: tamamlanırsa ek puan alırsın.`],
        action: { command: 'act', title: 'İstemiyorsan', options: [{ value: 'decline', label: 'Ben yokum', icon: '🙅' }] },
      };
    }
    if (id !== data.activeId || data.phase === 'result') return {};
    return {
      action:
        data.phase === 'choose'
          ? { command: 'act', title: 'Sıra sende!', options: [{ value: 'truth', label: 'Doğruluk', icon: '🗣️' }, { value: 'dare', label: 'Cesaret', icon: '🔥' }] }
          : { command: 'act', title: 'Bitince işaretle', options: [{ value: 'done', label: 'Yaptım', icon: '✅' }, { value: 'pass', label: data.q?.custom ? 'Yapmadım' : 'Pas', icon: '⏭️' }] },
    };
  },
};

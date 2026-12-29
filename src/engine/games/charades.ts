// Sessiz Sinema: anlatan filmi sözsüz canlandırır; ilk bilen kazanır. Zorluk seviyesi yoktur.
import { GAMES } from '../../games';
import type { GameModule } from '../engine';
import { activePlayers, bump, give, isGm, log, nameOf } from '../helpers';
import { timeOf } from '../times';
import type { Ctx } from '../state';
import { pickLine, type Pick } from './party';

/** Anlatan, bilinen her tur için yarım puan alır. */
const ACTOR_SHARE = 0.5;

interface Data {
  phase: 'ready' | 'play' | 'result';
  actor: string;
  /** Sıra, katılış anına göre döner. */
  joined: number;
  deadline: number;
  card: Pick | null;
  used: string[];
  winner: string | null;
}

function setTurn(ctx: Ctx, data: Data) {
  const players = activePlayers(ctx.state);
  const p = players.find((x) => x.joinedAt > data.joined) ?? players[0];
  Object.assign(data, { phase: 'ready', actor: p?.id ?? '', joined: p?.joinedAt ?? 0, deadline: 0, card: pickLine(ctx, 'charades', data.used), winner: null });
}

function finish(ctx: Ctx, data: Data, winner: string | null) {
  Object.assign(data, { phase: 'result', winner, deadline: 0 });
  if (winner) {
    give(ctx, winner, 'charades', 1);
    give(ctx, data.actor, 'charades', ACTOR_SHARE);
    bump(ctx, winner, 'guessed');
  }
  log(ctx, 'charades', `${GAMES.charades.short} “${data.card?.text}”: ${winner ? `ilk bilen ${nameOf(ctx.state, winner)}` : 'kimse bilemedi'}.`, !winner);
}

export const charades: GameModule<Data> = {
  async start(ctx) {
    const data: Data = { phase: 'ready', actor: '', joined: -1, deadline: 0, card: null, used: [], winner: null };
    setTurn(ctx, data);
    return data;
  },
  act(ctx, data, id, value) {
    if (id !== data.actor) return;
    if (data.phase === 'ready') {
      if (value === 'start') Object.assign(data, { phase: 'play', deadline: ctx.now + timeOf(ctx.state, 'charades') * 1000 });
      else if (value === 'change') data.card = pickLine(ctx, 'charades', data.used);
      return;
    }
    if (data.phase !== 'play') return;
    if (value === 'none') finish(ctx, data, null);
    else if (value !== data.actor && ctx.state.players[value]?.status === 'active') finish(ctx, data, value);
  },
  async next(ctx, data, id) {
    if (!isGm(ctx.state, id)) return true;
    if (data.phase === 'play') finish(ctx, data, null);
    else {
      setTurn(ctx, data);
      ctx.state.game!.round++;
    }
    return true;
  },
  tick(ctx, data) {
    if (data.phase === 'play' && ctx.now >= data.deadline) finish(ctx, data, null);
  },
  delay(data, ms) {
    if (data.deadline) data.deadline += ms;
  },
  auto: (data) => data.phase === 'result',
  gone(ctx, data, id) {
    if (id === data.actor && data.phase !== 'result') setTurn(ctx, data);
  },
  // Aralık: herkesin bir kez anlattığı tur.
  checkpoint: (state, data, round) => data.phase === 'result' && round % activePlayers(state).length === 0,
  pub(state, data) {
    const who = nameOf(state, data.actor);
    return {
      phase: data.phase,
      activeId: data.actor,
      subjectId: data.winner ?? undefined,
      title:
        data.phase === 'ready' ? `🎬 Sırada: ${who}`
        : data.phase === 'play' ? `🎬 ${who} anlatıyor`
        : data.winner ? `🏆 İlk bilen: ${nameOf(state, data.winner)}` : 'Kimse bilemedi ⏳',
      prompt: data.phase === 'result' ? data.card?.text : 'Konuşmak yok! İlk bilen kazanır.',
      deadline: data.deadline || undefined,
    };
  },
  priv(state, data, id) {
    if (data.phase === 'result') return {};
    if (id !== data.actor) return { info: ['İzle ve yüksek sesle tahmin et! 📣'] };
    const card = [`🎬 ${data.card?.text}`];
    const film = data.card ? { word: data.card.text, telling: true } : undefined;
    if (data.phase === 'ready') {
      return {
        info: card,
        card: film,
        action: { command: 'act', title: 'Sessizce anlatacaksın', options: [{ value: 'start', label: 'Başla', icon: '▶️' }, { value: 'change', label: 'Değiştir', icon: '⏭️' }] },
      };
    }
    return {
      info: card,
      card: film,
      action: {
        command: 'act',
        title: 'İlk kim bildi?',
        options: [...activePlayers(state).filter((p) => p.id !== id).map((p) => ({ value: p.id, label: p.name })), { value: 'none', label: 'Kimse', icon: '✖️' }],
      },
    };
  },
};

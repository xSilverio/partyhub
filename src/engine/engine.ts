import { DIFFICULTIES, GAME_NAMES, THEMES, MAX_PLAYERS, type Command, type Difficulty, type GameId, type ThemeId } from '../types';
import { OFFLINE_AFTER_MS } from '../net/transport';
import { activePlayers, HOST_ID, isGm, log, nameOf } from './helpers';
import type { Ctx, HostState } from './state';
import { isAvatar } from '../avatar';
import { isPerk, perkLocked } from '../perks';
import { basePublic, type PrivateGame, type PrivateView, type PublicGame, type PublicView } from './views';

export interface GameModule<D = any> {
  start(ctx: Ctx): Promise<D>;
  act(ctx: Ctx, data: D, playerId: string, value: string): void | Promise<void>;
  /** 'next' komutu; false dönerse oyun biter. Yetki kontrolü modüldedir. */
  next(ctx: Ctx, data: D, playerId: string): Promise<boolean>;
  tick?(ctx: Ctx, data: D): void | Promise<void>;
  gone?(ctx: Ctx, data: D, playerId: string): void;
  pub(state: HostState, data: D): Omit<PublicGame, 'id' | 'round'>;
  priv(state: HostState, data: D, playerId: string): PrivateGame;
}

export interface Extension {
  /** Komutu işlediyse true. */
  command?(ctx: Ctx, cmd: Command): boolean | Promise<boolean>;
  tick?(ctx: Ctx): void | Promise<void>;
  gone?(ctx: Ctx, playerId: string): void;
  pub?(state: HostState, view: PublicView): void;
  priv?(state: HostState, playerId: string, view: PrivateView): void;
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

export function createEngine(modules: Partial<Record<GameId, GameModule>>, extensions: Extension[] = []) {
  function removePlayer(ctx: Ctx, id: string, status: 'left' | 'kicked') {
    const { state } = ctx;
    const p = state.players[id];
    if (!p || p.status !== 'active') return;
    p.status = status;
    if (state.gmId === id) state.gmId = activePlayers(state)[0]?.id ?? null;
    log(ctx, status, `${p.name} partiden ayrıldı.`);
    if (state.game) modules[state.game.id]?.gone?.(ctx, state.game.data, id);
    extensions.forEach((e) => e.gone?.(ctx, id));
  }

  function endGame(ctx: Ctx) {
    const { state } = ctx;
    const game = state.game;
    if (!game) return;
    state.game = null;
    log(ctx, 'game_end', `${GAME_NAMES[game.id]} bitti.`);
    state.summary = {
      seq: ++state.seq,
      game: game.id,
      rows: activePlayers(state)
        .map((p) => ({ id: p.id, name: p.name, points: game.gained[p.id] ?? 0 }))
        .sort((a, b) => b.points - a.points),
    };
  }

  async function apply(ctx: Ctx, cmd: Command): Promise<void> {
    const { state } = ctx;
    const id = cmd.playerId;
    const value = text(cmd.payload.value, 200);
    if (cmd.type === 'join') {
      const name = text(cmd.payload.name, 20);
      // Aynı token ile dönüş (rejoin) mevcut oyuncuyu korur.
      if (!name || state.players[id]) return;
      const others = activePlayers(state);
      if (others.length >= MAX_PLAYERS) return;
      // Seçim listelerinde karışmasın diye aktif oyuncu adları benzersizdir.
      const taken = new Set(others.map((p) => p.name.toLocaleLowerCase('tr')));
      let unique = name;
      for (let n = 2; taken.has(unique.toLocaleLowerCase('tr')); n++) unique = `${name} ${n}`;
      state.players[id] = { id, name: unique, status: 'active', joinedAt: ctx.now, score: 0, breakdown: {} };
      state.gmId ??= id;
      log(ctx, 'join', `${unique} partiye katıldı.`);
      return;
    }
    if (id !== HOST_ID && state.players[id]?.status !== 'active') return;
    state.notice = null;
    // Eski sürümde kaydedilmiş, artık modülü olmayan oyun (ör. grup Ice Breaker) kapatılır.
    if (state.game && !modules[state.game.id]) state.game = null;

    switch (cmd.type) {
      case 'set_avatar': {
        const p = state.players[id];
        if (p && isAvatar(value)) p.avatar = value;
        return;
      }
      case 'set_perk': {
        const p = state.players[id];
        if (p && isPerk(value) && !perkLocked(state, p)) p.perk = value;
        return;
      }
      case 'leave':
        return removePlayer(ctx, id, 'left');
      case 'kick':
        if (isGm(state, id) && value !== id) removePlayer(ctx, value, 'kicked');
        return;
      case 'transfer_gm':
        // Yetki yalnızca aktif başka bir oyuncuya devredilir.
        if (isGm(state, id) && value !== state.gmId && state.players[value]?.status === 'active') {
          state.gmId = value;
          log(ctx, 'gm', `GM artık ${nameOf(state, value)}.`);
        }
        return;
      case 'set_theme':
        if (isGm(state, id) && THEMES.includes(value as ThemeId)) state.theme = value as ThemeId;
        return;
      case 'toggle_difficulty': {
        if (!isGm(state, id) || !DIFFICULTIES.includes(value as Difficulty)) return;
        const next = DIFFICULTIES.filter((d) => state.difficulties.includes(d) !== (d === value));
        // En az bir seviye seçili kalır.
        if (next.length) state.difficulties = next;
        return;
      }
      case 'start_game': {
        const mod = Object.hasOwn(modules, value) ? modules[value as GameId] : undefined;
        if (!mod || state.game || state.final) return;
        if (!isGm(state, id)) return;
        state.summary = null;
        const game = { id: value as GameId, round: 1, data: null as unknown, gained: {} };
        state.game = game;
        game.data = await mod.start(ctx);
        log(ctx, 'game_start', `${GAME_NAMES[game.id]} başladı${id === HOST_ID ? '' : ` (${nameOf(state, id)})`}.`);
        return;
      }
      case 'end_game':
        if (isGm(state, id)) endGame(ctx);
        return;
      case 'act':
        if (state.game && id !== HOST_ID) await modules[state.game.id]?.act(ctx, state.game.data, id, value);
        return;
      case 'next': {
        const game = state.game;
        if (!game) return;
        if (!(await modules[game.id]!.next(ctx, game.data, id))) endGame(ctx);
        return;
      }
      default:
        for (const e of extensions) if (await e.command?.(ctx, cmd)) return;
    }
  }

  async function tick(ctx: Ctx): Promise<void> {
    const game = ctx.state.game;
    if (game) await modules[game.id]?.tick?.(ctx, game.data);
    for (const e of extensions) await e.tick?.(ctx);
  }

  function views(state: HostState, presence: Record<string, number>) {
    const pub = basePublic(state, presence, OFFLINE_AFTER_MS);
    const game = state.game;
    const mod = game ? modules[game.id] : undefined;
    if (game && mod) pub.game = { id: game.id, round: game.round, ...mod.pub(state, game.data) };
    extensions.forEach((e) => e.pub?.(state, pub));

    const privates: Record<string, PrivateView> = {};
    for (const p of Object.values(state.players)) {
      const view: PrivateView = {
        id: p.id,
        name: p.name,
        status: p.status,
        isGm: p.id === state.gmId,
        score: p.score,
        avatar: p.avatar,
        perk: p.perk,
        perkLocked: perkLocked(state, p),
        breakdown: p.breakdown,
      };
      if (p.status === 'active') {
        if (game && mod) view.game = mod.priv(state, game.data, p.id);
        extensions.forEach((e) => e.priv?.(state, p.id, view));
      }
      privates[p.id] = view;
    }
    return { pub, privates };
  }

  return { apply, tick, views };
}

export type Engine = ReturnType<typeof createEngine>;

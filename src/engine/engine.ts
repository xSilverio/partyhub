import { hasMode, infoOf, type GameMode } from '../games';
import { THEMES, MAX_PLAYERS, type Command, type GameId, type ThemeId } from '../types';
import { OFFLINE_AFTER_MS } from '../net/transport';
import { activePlayers, HOST_ID, isGm, isStarted, levelsOf, log, nameOf, penaltyLevelsOf, toggleLevel } from './helpers';
import { setTvPref } from './tv-prefs';
import type { Ctx, GameState, HostState } from './state';
import { isAvatar } from '../avatar';
import { isPerk, perkLocked } from '../perks';
import { REACTIONS, REACT_COOLDOWN_MS, REACT_KEEP, type Reaction } from '../reactions';
import { isPenaltyMode } from '../penalties';
import { settleInterval } from './penalty';
import { setTime } from './times';
import { describeLast, undoLast } from './undo';
import { basePublic, stepKey, type AskState, type PrivateGame, type PrivateView, type PublicGame, type PublicView } from './views';

export interface GameModule<D = any> {
  start(ctx: Ctx): Promise<D>;
  act(ctx: Ctx, data: D, playerId: string, value: string): void | Promise<void>;
  /** 'next' komutu; false dönerse oyun biter. Yetki kontrolü modüldedir. */
  next(ctx: Ctx, data: D, playerId: string): Promise<boolean>;
  tick?(ctx: Ctx, data: D): void | Promise<void>;
  /** Bu aşama süre dolunca 'next' ile kendiliğinden geçilsin mi. */
  auto?(data: D): boolean;
  /** Ceza aralığının sonu olan ekran mı. */
  checkpoint?(state: HostState, data: D, round: number): boolean;
  /** Süre durdurulduğunda modülün kendi sayaçlarını öteler. */
  delay?(data: D, ms: number): void;
  gone?(ctx: Ctx, data: D, playerId: string): void;
  /** GM oyunu erken bitirdi: son puanlar burada verilir. */
  end?(ctx: Ctx, data: D): void;
  /** Soru soran oyunlar: GM soruyu oyunculara bırakabilir mi; şu an yeri yoksa boş. */
  askState?(state: HostState, data: D): AskState | undefined;
  /** Açık sorunun yerine (sonuçtaysa sıradakine) oyuncuların sorusu geçer; tur yarıdaysa sıraya alınır ya da sıradan çıkar. */
  askPlayers?(ctx: Ctx, data: D): void;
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

/** Herkes cevapladıktan sonra sonuç ekranının açık kaldığı süre. */
export const AUTO_NEXT_MS = 10000;
/** Görev cezası çıktıysa yapılacak kadar beklenir. */
const TASK_NEXT_MS = 40_000;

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
    state.pausedAt = null;
    log(ctx, 'game_end', `${infoOf(game.id, game.mode).name} bitti.`);
    state.summary = {
      seq: ++state.seq,
      game: game.id,
      ...(game.mode && { mode: game.mode }),
      rows: activePlayers(state)
        .map((p) => ({ id: p.id, name: p.name, points: game.gained[p.id] ?? 0 }))
        .sort((a, b) => b.points - a.points),
    };
  }

  /** Sonuç ekranına girildiyse geri sayımı başlatır, çıkıldıysa siler. */
  function arm(ctx: Ctx) {
    const game = ctx.state.game;
    if (!game) return;
    const mod = modules[game.id];
    if (mod?.auto?.(game.data)) game.autoAt ??= ctx.now + AUTO_NEXT_MS;
    else delete game.autoAt;
    const data = game.data as { phase?: string; at?: number } | null;
    if (!data || !mod?.checkpoint?.(ctx.state, data, game.round)) return;
    const shown = ctx.state.penalties;
    settleInterval(ctx, `${game.round}:${data.phase}:${data.at ?? 0}`);
    if (game.autoAt && ctx.state.penalties !== shown && ctx.state.penalties?.some((p) => p.level)) game.autoAt = ctx.now + TASK_NEXT_MS;
  }

  async function advance(ctx: Ctx, playerId: string) {
    const game = ctx.state.game!;
    delete game.autoAt;
    const shown = ctx.state.penalties;
    ctx.state.penalties = [];
    if (await modules[game.id]!.next(ctx, game.data, playerId)) return;
    // Oyun son aralığın cezalarıyla bittiyse özet ekranında da görünsün.
    ctx.state.penalties = shown;
    endGame(ctx);
  }

  async function apply(ctx: Ctx, cmd: Command): Promise<void> {
    await run(ctx, cmd);
    arm(ctx);
  }

  async function run(ctx: Ctx, cmd: Command): Promise<void> {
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

    // Bekleme odasında oyun, düello ve Ice Breaker açılamaz.
    if (['start_game', 'duel_challenge', 'ice_start', 'ice_match', 'ice_match_all', 'final_start'].includes(cmd.type) && !isStarted(state)) return;

    switch (cmd.type) {
      case 'start_party':
        if (isGm(state, id)) state.partyStarted = true;
        return;
      case 'toggle_tv_settings':
        if (isGm(state, id)) state.tvSettings = !state.tvSettings;
        return;
      case 'tv_set':
        // TV kendi ekranındaki değişikliği de bu komutla bildirir.
        if (id === HOST_ID || isGm(state, id)) setTvPref(state, value);
        return;
      case 'react': {
        if (id === HOST_ID || !Object.hasOwn(REACTIONS, value)) return;
        const last = (state.reactedAt ??= {});
        if (ctx.now - (last[id] ?? 0) < REACT_COOLDOWN_MS) return;
        last[id] = ctx.now;
        const n = (state.reactions?.at(-1)?.n ?? 0) + 1;
        state.reactions = [...(state.reactions ?? []), { n, r: value as Reaction, by: nameOf(state, id) }].slice(-REACT_KEEP);
        return;
      }
      // Oluşturucu bitince tek seferde gelir: "karakter|avantaj".
      case 'set_character': {
        const p = state.players[id];
        if (!p) return;
        const [avatar = '', perk = ''] = value.split('|');
        if (isAvatar(avatar)) p.avatar = avatar;
        if (isPerk(perk) && !perkLocked(state, p)) p.perk = perk;
        return;
      }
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
        if (!isGm(state, id)) return;
        // Oyun sürerken yalnızca o oyun değişir; sonraki oyun yine partinin ayarıyla başlar.
        (state.game ?? state).difficulties = toggleLevel(levelsOf(state), value);
        return;
      }
      case 'start_game': {
        // "lookalike" ya da "lookalike:funny"
        const [gameId = '', mode] = value.split(':');
        const mod = Object.hasOwn(modules, gameId) ? modules[gameId as GameId] : undefined;
        if (!mod || (mode !== undefined && !hasMode(gameId as GameId, mode)) || state.game || state.final) return;
        if (!isGm(state, id)) return;
        state.summary = null;
        state.pausedAt = null;
        state.penalties = [];
        const game: GameState = { id: gameId as GameId, ...(mode && { mode: mode as GameMode }), round: 1, difficulties: state.difficulties, data: null, gained: {} };
        state.game = game;
        game.data = await mod.start(ctx);
        log(ctx, 'game_start', `${infoOf(game.id, game.mode).name} başladı${id === HOST_ID ? '' : ` (${nameOf(state, id)})`}.`);
        return;
      }
      case 'undo_points':
        if (isGm(state, id)) undoLast(ctx);
        return;
      case 'toggle_qr':
        if (isGm(state, id)) state.qr = !state.qr;
        return;
      case 'set_penalty':
        if (isGm(state, id) && isPenaltyMode(value)) {
          state.penaltyMode = value;
          if (value === 'off') state.penalties = [];
        }
        return;
      case 'toggle_penalty_level':
        if (isGm(state, id)) state.penaltyLevels = toggleLevel(penaltyLevelsOf(state), value);
        return;
      case 'toggle_penalty_spicy':
        if (isGm(state, id)) state.penaltySpicy = state.penaltySpicy === false;
        return;
      case 'set_time':
        if (isGm(state, id)) setTime(state, value);
        return;
      case 'end_game':
        if (!isGm(state, id)) return;
        if (state.game) modules[state.game.id]?.end?.(ctx, state.game.data);
        endGame(ctx);
        return;
      case 'act':
        if (state.game && id !== HOST_ID) await modules[state.game.id]?.act(ctx, state.game.data, id, value);
        return;
      case 'next':
        if (!state.game) return;
        // Değer göndermeyen eski telefon sürümü eskisi gibi çalışır.
        if (value && value !== stepKey({ ...state.game, phase: modules[state.game.id]!.pub(ctx.state, state.game.data).phase })) return;
        await advance(ctx, id);
        return;
      case 'players_ask': {
        const { game } = state;
        const mod = game ? modules[game.id] : undefined;
        if (!game || !mod?.askPlayers || !isGm(state, id)) return;
        const now = mod.askState?.(state, game.data);
        if (now !== 'open' && now !== 'queued') return;
        if (value !== stepKey({ ...game, phase: mod.pub(state, game.data).phase })) return;
        const { round } = game;
        mod.askPlayers(ctx, game.data);
        if (game.round !== round) state.penalties = [];
        return;
      }
      case 'toggle_pause':
        if (isGm(state, id) && state.game) state.pausedAt = state.pausedAt ? null : ctx.now;
        return;
      default:
        for (const e of extensions) if (await e.command?.(ctx, cmd)) return;
    }
  }

  async function tick(ctx: Ctx): Promise<void> {
    const { state } = ctx;
    const game = state.game;
    const mod = game ? modules[game.id] : undefined;
    if (game && mod) {
      if (state.pausedAt) {
        // Durdurulmuşken sayaçlar geçen süre kadar ileri kayar; kalan süre sabit kalır.
        const ms = ctx.now - state.pausedAt;
        state.pausedAt = ctx.now;
        if (game.autoAt) game.autoAt += ms;
        mod.delay?.(game.data, ms);
      } else {
        await mod.tick?.(ctx, game.data);
        if (game.autoAt && ctx.now >= game.autoAt) await advance(ctx, HOST_ID);
      }
      arm(ctx);
    }
    for (const e of extensions) await e.tick?.(ctx);
  }

  function views(state: HostState, presence: Record<string, number>) {
    const pub = basePublic(state, presence, OFFLINE_AFTER_MS);
    const game = state.game;
    const mod = game ? modules[game.id] : undefined;
    if (game && mod) {
      pub.game = { id: game.id, ...(game.mode && { mode: game.mode }), round: game.round, ...mod.pub(state, game.data) };
      const ask = mod.askState?.(state, game.data);
      if (ask) pub.game.ask = ask;
      // Vampir Köylü'de puan oyun ortasında rolü ele vermesin.
      if (game.id !== 'vampire' || pub.game.phase === 'end') pub.game.gained = { ...game.gained };
      if (game.autoAt) Object.assign(pub.game, { deadline: game.autoAt, auto: true });
      if (state.pausedAt) {
        pub.game.paused = true;
        if (pub.game.deadline) pub.game.left = Math.max(0, Math.ceil((pub.game.deadline - state.pausedAt) / 1000));
        delete pub.game.deadline;
      }
    }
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
      if (view.isGm) view.undo = describeLast(state) || undefined;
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

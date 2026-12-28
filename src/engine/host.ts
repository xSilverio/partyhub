// TV üzerinde çalışan yetkili döngü: pull_commands -> motor -> publish.
import { describeSyncError } from '../net/errors';
import { roomCode, randomToken } from '../net/ids';
import type { Transport } from '../net/transport';
import { search as searchSpotify } from '../jukebox/spotify';
import { aiKeyStore, geminiJson, parseStrings } from '../questions/ai';
import { questionProvider } from '../questions/provider';
import { stockStore } from '../questions/stock';
import type { Command, TodKind, QuestionGame } from '../types';
import { createEngine } from './engine';
import { EXTENSIONS, MODULES } from './games';
import { HOST_ID } from './helpers';
import { newState, type Ctx, type HostState } from './state';
import type { PrivateView, PublicView } from './views';

const KEY = 'ph.host';
const TICK_MS = 700;

interface Saved {
  hostToken: string;
  state: HostState;
}

export function startHost(transport: Transport<PublicView, PrivateView>, onView: (v: PublicView) => void, onStatus: (error: string) => void = () => {}) {
  const aiKey = aiKeyStore();
  const provider = questionProvider({
    ai: () => {
      const key = aiKey.get();
      return key ? async (prompt) => parseStrings(await geminiJson(key, prompt)) : null;
    },
  });
  const engine = createEngine(MODULES, EXTENSIONS);

  let saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
  saved ??= { hostToken: randomToken(), state: newState(roomCode()) };

  const local: Command[] = [];
  let presence: Record<string, number> = {};
  let lastSent = '';
  let stopped = false;
  let timer: ReturnType<typeof setTimeout>;
  let ready = false;
  let busy = false;
  let again = false;

  const ctx = (): Ctx => ({
    state: saved!.state,
    now: Date.now(),
    rng: Math.random,
    draw: (game: QuestionGame, kind?: TodKind) => provider.next(game, saved!.state.difficulty, kind),
    searchTracks: searchSpotify,
    async pickHighlights(lines) {
      const key = aiKey.get();
      if (!key || !lines.length) return null;
      const numbered = lines.map((l, i) => `${i}: ${l}`).join('\n');
      const out = await geminiJson(
        key,
        `Bir parti gecesinin olay listesi aşağıda. En eğlenceli ve unutulmaz en fazla 8 olayı seç. Yalnızca indeks numaralarından oluşan JSON dizisi döndür.\n\n${numbered}`,
        12000,
      );
      return Array.isArray(out) ? out.map(Number) : null;
    },
  });

  async function step() {
    if (!ready) {
      try {
        await transport.createRoom(saved!.state.code, saved!.hostToken);
      } catch (e) {
        if (String(e).includes('room_taken')) saved = { hostToken: saved!.hostToken, state: newState(roomCode()) };
        throw e;
      }
      ready = true;
    }
    const inbox = await transport.pull(saved!.state.code, saved!.hostToken);
    presence = inbox.presence;
    for (const cmd of [...local.splice(0), ...inbox.commands]) {
      try {
        await engine.apply(ctx(), cmd);
      } catch (e) {
        console.error('[engine]', cmd.type, e);
      }
    }
    await engine.tick(ctx());
    if (stopped) return; // sıfırlama sırasında eski durum geri yazılmasın
    localStorage.setItem(KEY, JSON.stringify(saved));

    const { pub, privates } = engine.views(saved!.state, presence);
    onView(pub);
    const next = JSON.stringify([pub, privates]);
    if (next !== lastSent) {
      await transport.publish(saved!.state.code, saved!.hostToken, pub, privates);
      lastSent = next;
    }
  }

  async function loop() {
    clearTimeout(timer);
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    try {
      await step();
      onStatus('');
    } catch (e) {
      console.warn('[host]', e);
      onStatus(describeSyncError(e));
      // Oda sunucudan silinmişse (1 günlük temizlik, şemanın yeniden kurulması) yeniden kur.
      if (String(e).includes('forbidden')) {
        ready = false;
        lastSent = '';
      }
    }
    busy = false;
    if (stopped) return;
    timer = setTimeout(loop, again ? 0 : TICK_MS);
    again = false;
  }
  void loop();

  return {
    /** TV arayüzünden GM yetkili komut. */
    command(type: string, value?: string) {
      local.push({ id: randomToken(4), playerId: HOST_ID, type, payload: { value }, at: Date.now() });
      void loop();
    },
    aiKey,
    provider,
    /** Partiyi tamamen kapatır: yeni oda kodu, anahtar ve stok silinir. */
    reset() {
      stopped = true;
      clearTimeout(timer);
      localStorage.removeItem(KEY);
      aiKey.clear();
      stockStore().clear();
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
    },
  };
}

export type Host = ReturnType<typeof startHost>;

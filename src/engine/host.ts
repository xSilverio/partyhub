// TV üzerinde çalışan yetkili döngü: pull_commands -> motor -> publish.
import { describeSyncError } from '../net/errors';
import { roomCode, randomToken } from '../net/ids';
import type { Transport } from '../net/transport';
import { control as controlSpotify, search as searchSpotify } from '../jukebox/spotify';
import { aiKeyStore, geminiJson, parseQuestions } from '../questions/ai';
import { libraryStore } from '../questions/library';
import { questionProvider } from '../questions/provider';
import { stockStore } from '../questions/stock';
import type { Command, TodKind, QuestionGame } from '../types';
import { createEngine } from './engine';
import { EXTENSIONS, MODULES } from './games';
import { levelMultiplier } from '../score';
import { HOST_ID } from './helpers';
import { partyStore } from './parties';
import { newState, type Ctx, type HostState } from './state';
import type { PrivateView, PublicView } from './views';

const TICK_MS = 700;

interface Saved {
  hostToken: string;
  state: HostState;
}

export function startHost(
  transport: Transport<PublicView, PrivateView>,
  code: string,
  onView: (v: PublicView) => void,
  onStatus: (error: string) => void = () => {},
  /** Oda kodu başkasınınsa parti yeni koda taşınır. */
  onCode: (code: string) => void = () => {},
) {
  const aiKey = aiKeyStore();
  const library = libraryStore();
  const provider = questionProvider({
    library,
    ai: () => {
      const key = aiKey.get();
      return key ? async (prompt) => parseQuestions(await geminiJson(key, prompt), levelMultiplier(saved.state.difficulties)) : null;
    },
  });
  const engine = createEngine(MODULES, EXTENSIONS);

  const parties = partyStore();
  const stored = parties.get(code);
  let saved: Saved = stored ? { hostToken: stored.hostToken, state: stored.state } : { hostToken: randomToken(), state: newState(code) };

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
    draw: (game: QuestionGame, kind?: TodKind) => {
      const levels = saved!.state.difficulties;
      return provider.next(game, levels[Math.floor(Math.random() * levels.length)]!, kind);
    },
    knowQuestions: () => library.get().know,
    whoWrotePrompts: () => library.get().whoWrote,
    searchTracks: searchSpotify,
    controlMusic: controlSpotify,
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
        if (String(e).includes('room_taken')) {
          parties.remove(saved!.state.code);
          saved = { hostToken: saved!.hostToken, state: newState(roomCode()) };
          parties.save(saved);
          onCode(saved.state.code);
        }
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
    parties.save(saved!);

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
    library,
    clearStock: () => stockStore().clear(),
    /**
     * Bu partiyi siler. Başka parti kalmadıysa anahtar ve stok da silinir ve true döner.
     */
    reset(): boolean {
      stopped = true;
      clearTimeout(timer);
      parties.remove(saved!.state.code);
      if (parties.list().length) return false;
      aiKey.clear();
      stockStore().clear();
      return true;
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
    },
  };
}

export type Host = ReturnType<typeof startHost>;

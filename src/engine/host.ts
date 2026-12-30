// TV üzerinde çalışan yetkili döngü: pull_commands -> motor -> publish.
import { describeSyncError } from '../net/errors';
import { roomCode, randomToken } from '../net/ids';
import type { Transport } from '../net/transport';
import { addToQueue, control as controlSpotify, search as searchSpotify } from '../jukebox/spotify';
import { aiKeyStore, geminiJson, parseQuestions } from '../questions/ai';
import { libraryStore } from '../questions/library';
import { questionProvider } from '../questions/provider';
import { stockStore } from '../questions/stock';
import type { Command, TodKind, QuestionGame } from '../types';
import { createEngine } from './engine';
import { EXTENSIONS, MODULES } from './games';
import { levelMultiplier } from '../score';
import { levelsOf } from './helpers';
import { HOST_ID } from './helpers';
import { partyStore } from './parties';
import { newState, type Ctx, type HostState } from './state';
import type { PrivateView, PublicView } from './views';

/** Süreler ve geri sayımlar için yerel döngü; ağ isteği değildir. */
const TICK_MS = 500;
/** Bildirim kanalı yokken komut sorma aralığı. */
const PULL_MS = 700;
/** Kanal açıkken yedek sorma aralığı (bildirim kaçarsa ve çevrimiçi durumu için). */
const SAFETY_PULL_MS = 5000;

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
      return key ? async (prompt) => parseQuestions(await geminiJson(key, prompt), levelMultiplier(levelsOf(saved.state))) : null;
    },
  });
  const engine = createEngine(MODULES, EXTENSIONS);

  const parties = partyStore();
  const stored = parties.get(code);
  let saved: Saved = stored ? { hostToken: stored.hostToken, state: stored.state } : { hostToken: randomToken(), state: newState(code) };

  const local: Command[] = [];
  let presence: Record<string, number> = {};
  let lastSent = '';
  let lastSaved = '';
  let stopped = false;
  let timer: ReturnType<typeof setTimeout>;
  let ready = false;
  let busy = false;
  let again = false;
  let wanted = true;
  let pulledAt = 0;
  const live = transport.live?.(code, (kind) => {
    if (kind !== 'cmd') return;
    wanted = true;
    if (owner && !stopped) void loop();
  });
  let owner = typeof navigator === 'undefined' || !navigator.locks;

  const ctx = (): Ctx => ({
    state: saved!.state,
    now: Date.now(),
    rng: Math.random,
    draw: (game: QuestionGame, kind?: TodKind, levels = levelsOf(saved!.state)) => {
      return provider.next(game, levels[Math.floor(Math.random() * levels.length)]!, kind);
    },
    knowQuestions: () => library.get().know,
    lists: (name) => library.get()[name],
    searchTracks: searchSpotify,
    controlMusic: controlSpotify,
    queueTrack: addToQueue,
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
    let inbox: { commands: Command[] } = { commands: [] };
    if (wanted || Date.now() - pulledAt >= (live?.up() ? SAFETY_PULL_MS : PULL_MS)) {
      wanted = false;
      pulledAt = Date.now();
      const got = await transport.pull(saved!.state.code, saved!.hostToken);
      presence = got.presence;
      inbox = got;
    }
    for (const cmd of [...local.splice(0), ...inbox.commands]) {
      try {
        await engine.apply(ctx(), cmd);
      } catch (e) {
        console.error('[engine]', cmd.type, e);
      }
    }
    await engine.tick(ctx());
    if (stopped) return; // sıfırlama sırasında eski durum geri yazılmasın
    const snapshot = JSON.stringify(saved!.state);
    if (snapshot !== lastSaved) parties.save(saved!), (lastSaved = snapshot);

    const { pub, privates } = engine.views(saved!.state, presence);
    onView(pub);
    // Tepkiler yalnızca TV'de uçar; telefonlara gönderilmez.
    const shared = { ...pub, reactions: [] };
    const next = JSON.stringify([shared, privates]);
    if (next !== lastSent) {
      await transport.publish(saved!.state.code, saved!.hostToken, { ...shared, at: Date.now() }, privates);
      lastSent = next;
      live?.ping('state');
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
  // Aynı parti iki sekmede açılırsa komutlar bölünmesin: biri bekler.
  let release = () => {};
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  if (!locks) void loop();
  else {
    const waiting = setTimeout(() => onStatus('Bu parti başka bir sekmede açık. Orayı kapatınca burada devam eder.'), 1500);
    void locks.request(`ph-host-${code}`, () => {
      clearTimeout(waiting);
      if (stopped) return;
      // Beklerken öteki sekmenin yazdığı durum alınır.
      const fresh = parties.get(code);
      if (fresh) saved = { hostToken: fresh.hostToken, state: fresh.state };
      owner = true;
      void loop();
      return new Promise<void>((done) => (release = done));
    });
  }
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    live?.close();
    release();
  };

  return {
    /** TV arayüzünden GM yetkili komut. */
    command(type: string, value?: string) {
      local.push({ id: randomToken(4), playerId: HOST_ID, type, payload: { value }, at: Date.now() });
      if (owner) void loop();
    },
    aiKey,
    provider,
    library,
    clearStock: () => stockStore().clear(),
    /**
     * Bu partiyi siler. Başka parti kalmadıysa anahtar ve stok da silinir ve true döner.
     */
    reset(): boolean {
      stop();
      void transport.closeRoom?.(saved!.state.code, saved!.hostToken).catch((e) => console.warn('[host]', e));
      parties.remove(saved!.state.code);
      if (parties.list().length) return false;
      aiKey.clear();
      stockStore().clear();
      return true;
    },
    stop,
  };
}

export type Host = ReturnType<typeof startHost>;

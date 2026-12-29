// Firebase Realtime Database adaptörü. Erişim kuralları firebase/database.rules.json dosyasındadır.
// Veriler sürekli dinlenir: okuma ve pull bellekten yanıtlanır, değişiklik anında 'cmd'/'state' olarak bildirilir.
// Görünümler JSON metni olarak saklanır; RTDB boş dizi ve null alanları atar.
import type { Command } from '../types';
import type { FirebaseConfig } from './config';
import { playerIdFor } from './ids';
import type { Ping } from './live';
import type { Inbox, Transport } from './transport';

const WAIT_MS = 8000;
/** Oyuncu başına bekleyebilecek komut sayısı (kurallardaki s0..s29). */
const SLOTS = 30;

interface Watch {
  code: string;
  value: unknown;
  first: Promise<void>;
  stop(): void;
}

interface Stored {
  type: string;
  body: string;
  at: number;
  n: number;
}

const within = <T>(work: Promise<T>): Promise<T> =>
  new Promise((ok, no) => {
    const timer = setTimeout(() => no(new Error('firebase: zaman aşımı')), WAIT_MS);
    work.then(ok, no).finally(() => clearTimeout(timer));
  });

const denied = (e: unknown) => /permission.denied/i.test(String(e));

export function firebaseTransport<Pub, Priv>(config: FirebaseConfig, appName = 'ph'): Transport<Pub, Priv> {
  let connected = false;
  let offset = 0;
  let online: (() => void)[] = [];

  async function load() {
    const [{ initializeApp }, { getAuth, signInAnonymously }, d] = await Promise.all([
      import('firebase/app'),
      import('firebase/auth'),
      import('firebase/database'),
    ]);
    const app = initializeApp(config, appName);
    const auth = getAuth(app);
    await auth.authStateReady();
    const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
    const db = d.getDatabase(app);
    d.onValue(d.ref(db, '.info/connected'), (s) => {
      connected = s.val() === true;
      if (connected) online.splice(0).forEach((done) => done());
    });
    d.onValue(d.ref(db, '.info/serverTimeOffset'), (s) => (offset = Number(s.val()) || 0));
    return { d, db, uid: user.uid };
  }

  let sdk: ReturnType<typeof load> | undefined;
  const ready = () =>
    (sdk ??= load().catch((e) => {
      sdk = undefined; // bağlantı gelince yeniden denenir
      throw e;
    }));
  /** Kopukken yazma kuyruğa girip sonradan uygulanmasın diye bağlantı beklenir. */
  async function linked() {
    const fb = await within(ready());
    if (!connected) await within(new Promise<void>((done) => online.push(done)));
    return fb;
  }

  const listeners = new Map<string, Set<(kind: Ping) => void>>();
  const watches = new Map<string, Watch>();

  async function watch(code: string, path: string, kind?: Ping): Promise<unknown> {
    const { d, db } = await within(ready());
    let w = watches.get(path);
    if (!w) {
      let ok!: () => void;
      let no!: (e: Error) => void;
      const entry: Watch = { code, value: null, first: new Promise<void>((a, b) => ((ok = a), (no = b))), stop: () => {} };
      watches.set(path, entry);
      entry.stop = d.onValue(
        d.ref(db, path),
        (snap) => {
          entry.value = snap.val();
          ok();
          if (kind && entry.value !== null) queueMicrotask(() => listeners.get(code)?.forEach((on) => on(kind)));
        },
        (e) => {
          watches.delete(path);
          no(e);
        },
      );
      w = entry;
    }
    await within(w.first);
    return w.value;
  }

  const exists = async (code: string) => {
    const { d, db } = await linked();
    return (await within(d.get(d.ref(db, `owners/${code}/uid`)))).exists();
  };

  /** Sahiplik token ile kanıtlanır: aynı token her zaman geri alabilir, başkası alamaz. */
  const claims = new Map<string, Promise<void>>();
  function claim(path: string, token: string): Promise<void> {
    const key = `${path}|${token}`;
    let done = claims.get(key);
    if (!done) {
      done = linked().then(({ d, db, uid }) => within(d.set(d.ref(db, path), { uid, token })));
      claims.set(key, done);
      done.catch(() => claims.delete(key));
    }
    return done;
  }

  async function asHost(code: string, hostToken: string) {
    try {
      await claim(`owners/${code}`, hostToken);
    } catch (e) {
      throw denied(e) ? new Error('forbidden') : e;
    }
  }

  async function asPlayer(code: string, token: string) {
    const id = await playerIdFor(token);
    try {
      await claim(`players/${code}/${id}`, token);
    } catch (e) {
      throw denied(e) && !(await exists(code)) ? new Error('no_room') : e;
    }
    return id;
  }

  let count = Math.floor(Math.random() * SLOTS);

  return {
    kind: 'firebase',
    live(code, on) {
      const set = listeners.get(code) ?? new Set<(kind: Ping) => void>();
      listeners.set(code, set.add(on));
      return {
        up: () => connected,
        ping: () => {}, // değişiklikler veritabanından gelir
        close() {
          set.delete(on);
          if (set.size) return;
          for (const [path, w] of watches) if (w.code === code) w.stop(), watches.delete(path);
        },
      };
    },
    async createRoom(code, hostToken) {
      claims.delete(`owners/${code}|${hostToken}`);
      try {
        await claim(`owners/${code}`, hostToken);
      } catch (e) {
        throw denied(e) && (await exists(code)) ? new Error('room_taken') : e;
      }
    },
    async publish(code, hostToken, pub, privates) {
      await asHost(code, hostToken);
      const { d, db } = await linked();
      const changes: Record<string, string> = { [`public/${code}`]: JSON.stringify(pub) };
      for (const [id, state] of Object.entries(privates)) changes[`private/${code}/${id}`] = JSON.stringify(state);
      try {
        await within(d.update(d.ref(db), changes));
      } catch (e) {
        claims.delete(`owners/${code}|${hostToken}`);
        throw denied(e) ? new Error('forbidden') : e;
      }
    },
    async pull(code, hostToken): Promise<Inbox> {
      await asHost(code, hostToken);
      const [queued, beats] = (await Promise.all([watch(code, `cmd/${code}`, 'cmd'), watch(code, `presence/${code}`)])) as [
        Record<string, Record<string, Stored>> | null,
        Record<string, number> | null,
      ];
      const found: (Command & { n: number })[] = [];
      const taken: Record<string, null> = {};
      for (const [playerId, slots] of Object.entries(queued ?? {})) {
        for (const [slot, c] of Object.entries(slots)) {
          taken[`${playerId}/${slot}`] = null;
          let payload: Record<string, unknown>;
          try {
            payload = JSON.parse(c.body) as Record<string, unknown>;
          } catch {
            continue; // bozuk komut yalnızca silinir
          }
          found.push({ id: `${playerId}-${c.at}-${c.n}`, playerId, type: c.type, payload, at: c.at, n: c.n });
        }
      }
      if (found.length || Object.keys(taken).length) {
        const { d, db } = await linked();
        // Onay beklenmez: silme bellekte hemen görünür, komut ikinci kez alınmaz.
        void d.update(d.ref(db, `cmd/${code}`), taken).catch((e) => console.warn('[firebase]', e));
      }
      const commands = found.sort((a, b) => a.at - b.at || a.n - b.n).map(({ n: _n, ...c }) => c);
      const now = Date.now() + offset;
      const presence = Object.fromEntries(Object.entries(beats ?? {}).map(([id, at]) => [id, Math.max(0, now - at)]));
      return { commands, presence };
    },
    async send(code, token, type, payload = {}) {
      const id = await asPlayer(code, token);
      const { d, db } = await linked();
      const n = count++;
      try {
        await within(d.set(d.ref(db, `cmd/${code}/${id}/s${n % SLOTS}`), { type, body: JSON.stringify(payload), at: d.serverTimestamp(), n }));
      } catch (e) {
        throw denied(e) ? new Error('rate_limited') : e;
      }
    },
    async heartbeat(code, token) {
      let id: string;
      try {
        id = await asPlayer(code, token);
      } catch (e) {
        if (String(e).includes('no_room')) return;
        throw e;
      }
      const { d, db } = await linked();
      await within(d.set(d.ref(db, `presence/${code}/${id}`), d.serverTimestamp()));
    },
    async getPublic(code) {
      const text = (await watch(code, `public/${code}`, 'state')) as string | null;
      return text ? (JSON.parse(text) as Pub) : null;
    },
    async getPrivate(code, token) {
      let id: string;
      try {
        id = await asPlayer(code, token);
      } catch (e) {
        if (String(e).includes('no_room')) return null;
        throw e;
      }
      const text = (await watch(code, `private/${code}/${id}`, 'state')) as string | null;
      return text ? (JSON.parse(text) as Priv) : null;
    },
  };
}

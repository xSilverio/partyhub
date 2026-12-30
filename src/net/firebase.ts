// Firebase Realtime Database adaptörü. Erişim kuralları firebase/database.rules.json dosyasındadır.
// Veriler sürekli dinlenir: okuma ve pull bellekten yanıtlanır, değişiklik anında 'cmd'/'state' olarak bildirilir.
// Görünümler JSON metni olarak saklanır; RTDB boş dizi ve null alanları atar.
import type { Command } from '../types';
import type { FirebaseConfig } from './config';
import { playerIdFor, randomToken } from './ids';
import type { Ping } from './live';
import { isPatch, join, splitter } from './split';
import type { Inbox, Transport } from './transport';

const WAIT_MS = 8000;
/** Oyuncu başına bekleyebilecek komut sayısı (kurallardaki s0..s29). */
const SLOTS = 30;
/** Firebase bir ağdan saatte sınırlı sayıda yeni cihaz kabul eder; dolunca bu aralıkla denenir. */
const LIMIT_MS = 30000;
/** Odanın yan kayıtları: tam görünüm ve TV'nin durumu. Oda kodları 4 harfli olduğundan başka odayla çakışmaz. */
const baseOf = (code: string) => `${code}B`;
const tvOf = (code: string) => `${code}T`;
const TV = { on: '1', off: '0', gone: 'x' };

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
      if (!connected) return;
      online.splice(0).forEach((done) => done());
      for (const code of hosted) void attend(code);
    });
    d.onValue(d.ref(db, '.info/serverTimeOffset'), (s) => (offset = Number(s.val()) || 0));
    return { d, db, uid: user.uid };
  }

  /** Bu cihazın TV'si olduğu odalar. */
  const hosted = new Set<string>();
  /** Odanın veritabanındaki içeriği (yol -> metin). Asıl kayıt TV'nin tarayıcısındadır. */
  const content = new Map<string, Record<string, string>>();
  const without = (code: string, tv: string): Record<string, string | null> => ({
    ...Object.fromEntries([`public/${code}`, `public/${baseOf(code)}`, ...Object.keys(content.get(code) ?? {})].map((path) => [path, null])),
    [`public/${tvOf(code)}`]: tv,
  });
  /** TV kapanır ya da koparsa sunucu telefonlara bildirir ve içeriği siler; dönünce içerik geri yazılır. */
  async function attend(code: string) {
    try {
      const { d, db } = await within(ready());
      void d.onDisconnect(d.ref(db)).update(without(code, TV.off)).catch(() => {});
      await d.update(d.ref(db), { ...content.get(code), [`public/${tvOf(code)}`]: TV.on });
      const key = `tv:${code}`;
      if (!hosted.has(code) || watches.has(key)) return;
      // Eski bağlantının gecikmiş "kapandı" kaydı açık TV'yi kapalı göstermesin.
      const stop = d.onValue(d.ref(db, `public/${tvOf(code)}`), (s) => {
        if (s.val() !== TV.on && connected && hosted.has(code)) queueMicrotask(() => void attend(code));
      });
      watches.set(key, { code, value: null, first: Promise.resolve(), stop });
    } catch (e) {
      console.warn('[firebase]', e);
    }
  }

  let sdk: ReturnType<typeof load> | undefined;
  const ready = () =>
    (sdk ??= load().catch((e) => {
      // Bağlantı gelince yeniden denenir; giriş sınırında ise sınırı uzatmamak için beklenir.
      const again = () => void (sdk = undefined);
      if (/too-many-requests/.test(String(e))) setTimeout(again, LIMIT_MS);
      else again();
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

  /** Son yazılanlar: değişmeyen veri yeniden gönderilmez. */
  const sent = new Map<string, { split: ReturnType<typeof splitter>; privates: Map<string, string> }>();
  /** Son kurulan görünüm; metin olarak, çünkü alan taraf nesneyi değiştirir. */
  const seen = new Map<string, string>();
  /** İçerik yokken (TV kapalı) son görünüm ekranda kalır; parti silindiyse kalmaz. */
  const remembered = <T>(code: string, key: string, now: T | null | undefined): T | null => {
    if (now) return seen.set(key, JSON.stringify(now)), now;
    const old = watches.get(`public/${tvOf(code)}`)?.value === TV.gone ? undefined : seen.get(key);
    return old ? (JSON.parse(old) as T) : null;
  };

  let count = Math.floor(Math.random() * SLOTS);

  return {
    kind: 'firebase',
    live(code, on) {
      const set = listeners.get(code) ?? new Set<(kind: Ping) => void>();
      listeners.set(code, set.add(on));
      return {
        up: () => connected,
        trouble() {
          const tv = watches.get(`public/${tvOf(code)}`)?.value;
          if (tv === TV.gone) return 'gone';
          return !connected ? 'offline' : tv === TV.off ? 'tv' : '';
        },
        ping: () => {}, // değişiklikler veritabanından gelir
        close() {
          set.delete(on);
          if (set.size) return;
          for (const key of seen.keys()) if (key.startsWith(`${code}:`)) seen.delete(key);
          if (hosted.delete(code)) {
            void ready()
              .then(({ d, db }) => d.update(d.ref(db), without(code, TV.off)))
              .catch(() => {});
          }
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
      sent.delete(code);
      await Promise.all([claim(`owners/${baseOf(code)}`, hostToken), claim(`owners/${tvOf(code)}`, hostToken)]);
      hosted.add(code);
      void attend(code);
    },
    async publish(code, hostToken, pub, privates) {
      await asHost(code, hostToken);
      const { d, db } = await linked();
      let last = sent.get(code);
      if (!last) sent.set(code, (last = { split: splitter(() => randomToken(4)), privates: new Map() }));
      const changes: Record<string, string> = {};
      const view = last.split.next(pub as object);
      if (view) changes[`public/${code}`] = view.text;
      if (view?.base) changes[`public/${baseOf(code)}`] = view.base;
      for (const [id, state] of Object.entries(privates)) {
        const text = JSON.stringify(state);
        if (last.privates.get(id) === text) continue;
        last.privates.set(id, text);
        changes[`private/${code}/${id}`] = text;
      }
      if (!Object.keys(changes).length) return;
      const known = content.get(code);
      content.set(code, { ...known, ...changes });
      // Yeni oyuncunun özel kaydı da TV kapanınca silinecekler arasına girer.
      if (Object.keys(changes).some((path) => !known || !(path in known))) {
        void d.onDisconnect(d.ref(db)).update(without(code, TV.off)).catch(() => {});
      }
      try {
        await within(d.update(d.ref(db), changes));
      } catch (e) {
        sent.delete(code);
        claims.delete(`owners/${code}|${hostToken}`);
        throw denied(e) ? new Error('forbidden') : e;
      }
    },
    async closeRoom(code, hostToken) {
      await asHost(code, hostToken);
      const { d, db } = await linked();
      hosted.delete(code);
      sent.delete(code);
      await d.onDisconnect(d.ref(db, `public/${tvOf(code)}`)).cancel();
      await within(d.update(d.ref(db), without(code, TV.gone)));
      content.delete(code);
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
      const [text] = (await Promise.all([
        watch(code, `public/${code}`, 'state'),
        watch(code, `public/${tvOf(code)}`, 'state').catch(() => null),
      ])) as [string | null, unknown];
      if (!text) return remembered<Pub>(code, `${code}:`, null);
      const base = isPatch(text) ? ((await watch(code, `public/${baseOf(code)}`, 'state')) as string | null) : null;
      // Yeni taban bir an geç gelirse son görünüm kalır; gelince yeniden okunur.
      return remembered<Pub>(code, `${code}:`, join<Pub>((watches.get(`public/${code}`)?.value as string | null) ?? text, base));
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
      return remembered<Priv>(code, `${code}:${id}`, text ? (JSON.parse(text) as Priv) : null);
    },
  };
}

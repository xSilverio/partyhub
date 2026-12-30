// Supabase Realtime "broadcast": veri taşımayan "bir şey değişti" dürtmesi.
// Gizli bilgi kanaldan geçmez; alan taraf veriyi her zamanki gibi kendi token'ıyla çeker.
// Kanal kurulamaz ya da koparsa `up()` false döner ve sık yoklama devam eder.

export type Ping = 'cmd' | 'state';

/** Telefonun oyuncuya söylemesi gereken bağlantı sorunu. */
export type Trouble = '' | 'offline' | 'tv' | 'gone';

export interface Live {
  up(): boolean;
  /** Bilinmiyorsa tanımsızdır. */
  trouble?(): Trouble;
  ping(kind: Ping): void;
  close(): void;
}

const BEAT_MS = 25000;
const RETRY_MS = 3000;

export function realtime(url: string, key: string, code: string, on: (kind: Ping) => void, Socket = globalThis.WebSocket): Live {
  const address = `${url.replace(/^http/, 'ws').replace(/\/+$/, '')}/realtime/v1/websocket?apikey=${encodeURIComponent(key)}&vsn=1.0.0`;
  const topic = `realtime:ph-${code}`;
  let ws: WebSocket | undefined;
  let joined = false;
  let closed = false;
  let ref = 0;
  /** Yanıtı beklenen kalp atışı: gelmezse bağlantı ölü sayılır (uyuyan telefon). */
  let waiting = false;
  let beat: ReturnType<typeof setInterval> | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;

  const send = (to: string, event: string, payload: unknown) => ws?.send(JSON.stringify({ topic: to, event, payload, ref: String(++ref) }));

  const open = () => {
    if (closed || !Socket) return;
    ws = new Socket(address);
    ws.onopen = () => {
      send(topic, 'phx_join', { config: { broadcast: { self: false }, private: false } });
      waiting = false;
      beat = setInterval(() => {
        if (waiting) return ws?.close();
        waiting = true;
        send('phoenix', 'heartbeat', {});
      }, BEAT_MS);
    };
    ws.onmessage = (e) => {
      let m: { topic?: string; event?: string; payload?: { status?: string; event?: string } };
      try {
        m = JSON.parse(String(e.data));
      } catch {
        return;
      }
      if (m.topic === 'phoenix') waiting = false;
      if (m.topic !== topic) return;
      if (m.event === 'phx_reply' && m.payload?.status === 'ok') {
        // Bağlanırken kaçan değişiklik olmasın.
        if (!joined) (joined = true), on('state'), on('cmd');
      }
      else if (m.event === 'phx_error' || m.event === 'phx_close') ws?.close();
      else if (m.event === 'broadcast' && (m.payload?.event === 'cmd' || m.payload?.event === 'state')) on(m.payload.event);
    };
    ws.onclose = () => {
      joined = false;
      clearInterval(beat);
      if (!closed) retry = setTimeout(open, RETRY_MS);
    };
  };
  open();

  return {
    up: () => joined && ws?.readyState === 1,
    ping(kind) {
      if (joined && ws?.readyState === 1) send(topic, 'broadcast', { type: 'broadcast', event: kind, payload: {} });
    },
    close() {
      closed = true;
      clearInterval(beat);
      clearTimeout(retry);
      ws?.close();
    },
  };
}

import { describe, expect, it, vi } from 'vitest';
import { realtime } from '../src/net/live';
import { poll } from '../src/net/transport';

class FakeSocket {
  static last: FakeSocket;
  readyState = 1;
  sent: { topic: string; event: string; payload: { event?: string } }[] = [];
  onopen?: () => void;
  onmessage?: (e: { data: string }) => void;
  onclose?: () => void;
  constructor(public url: string) {
    FakeSocket.last = this;
  }
  send(data: string) {
    this.sent.push(JSON.parse(data));
  }
  close() {
    this.readyState = 3;
    this.onclose?.();
  }
  reply(msg: unknown) {
    this.onmessage?.({ data: JSON.stringify(msg) });
  }
}

describe('anlık bildirim kanalı', () => {
  it('katılınca açılır, dürtmeyi iletir, veri taşımaz', () => {
    const got: string[] = [];
    const live = realtime('https://x.supabase.co/', 'k', 'ABCD', (k) => got.push(k), FakeSocket as unknown as typeof WebSocket);
    const ws = FakeSocket.last;
    expect(ws.url.startsWith('wss://x.supabase.co/realtime/v1/websocket?apikey=k')).toBe(true);
    expect(live.up()).toBe(false);
    live.ping('cmd');
    ws.onopen!();
    ws.reply({ topic: 'realtime:ph-ABCD', event: 'phx_reply', payload: { status: 'ok' } });
    expect(live.up()).toBe(true);
    got.length = 0;
    ws.reply({ topic: 'realtime:ph-ABCD', event: 'broadcast', payload: { event: 'state' } });
    expect(got).toEqual(['state']);
    live.ping('cmd');
    expect(ws.sent.at(-1)).toMatchObject({ event: 'broadcast', payload: { event: 'cmd', payload: {} } });
    live.close();
    expect(live.up()).toBe(false);
  });

  it('yoklama now() ile beklemeden yinelenir', async () => {
    vi.useFakeTimers();
    let n = 0;
    const stop = poll(async () => void n++, 10000);
    await vi.advanceTimersByTimeAsync(0);
    stop.now();
    await vi.advanceTimersByTimeAsync(0);
    expect(n).toBe(2);
    stop();
    vi.useRealTimers();
  });
});

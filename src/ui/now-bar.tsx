// En altta duran "şu an çalıyor" ilerleme çubuğu (TV ve telefon).
import { useEffect, useState } from 'preact/hooks';
import type { NowPlaying } from '../engine/state';

export const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

export const positionAt = (now: NowPlaying, time: number) =>
  Math.min(now.duration, Math.max(0, now.progress + (now.playing ? time - now.at : 0)));

export function NowBar({ now }: { now: NowPlaying }) {
  const [time, setTime] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setTime(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  const position = positionAt(now, time);
  return (
    <div class="now-bar">
      <div class="now-title">
        {now.playing ? '▶️' : '⏸️'} <b>{now.title}</b> <span class="muted">{now.artist}</span>
      </div>
      <div class="now-row">
        <span>{clock(position)}</span>
        <div class="now-track" role="progressbar" aria-valuenow={Math.round(position / 1000)} aria-valuemax={Math.round(now.duration / 1000)}>
          <div class="now-fill" style={{ width: `${now.duration ? (position / now.duration) * 100 : 0}%` }} />
        </div>
        <span>{clock(now.duration)}</span>
      </div>
    </div>
  );
}

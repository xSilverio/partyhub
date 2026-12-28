import { useEffect, useState } from 'preact/hooks';

export function Countdown({ deadline, auto, paused, left }: { deadline?: number; auto?: boolean; paused?: boolean; left?: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  if (paused) return <div class="countdown">⏸ {left ?? ''}</div>;
  if (!deadline) return null;
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  // Otomatik geçiş sayacı küçük durur; asıl sonuç ekranda öne çıksın.
  return auto ? <div class="muted">Sıradaki: {seconds} sn</div> : <div class={`countdown ${seconds <= 10 && seconds > 0 ? 'urgent' : ''}`}>{seconds}</div>;
}

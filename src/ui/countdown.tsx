import { useEffect, useState } from 'preact/hooks';

export function Countdown({ deadline }: { deadline?: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  if (!deadline) return null;
  return <div class="countdown">{Math.max(0, Math.ceil((deadline - now) / 1000))}</div>;
}

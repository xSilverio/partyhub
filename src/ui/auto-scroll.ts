// TV'yi kimse kaydırmaz: sığmayan içerik kendiliğinden yavaşça aşağı iner, biraz bekler ve yukarı çıkar.
import { useEffect, useRef } from 'preact/hooks';

const STEP_MS = 40;
const HOLD = 3000 / STEP_MS;

export function useAutoScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    let wait = HOLD;
    let dir = 1;
    const timer = setInterval(() => {
      const el = ref.current;
      if (!el) return;
      const end = el.scrollHeight - el.clientHeight;
      // Sığıyorsa ya da yeni içerik geldiyse üstten başlanır.
      if (end <= 1) return void ((el.scrollTop = 0), (wait = HOLD), (dir = 1));
      if (wait > 0) return void wait--;
      el.scrollTop += dir;
      if (el.scrollTop <= 0 || el.scrollTop >= end - 1) (dir = el.scrollTop <= 0 ? 1 : -1), (wait = HOLD);
    }, STEP_MS);
    return () => clearInterval(timer);
  }, []);
  return ref;
}

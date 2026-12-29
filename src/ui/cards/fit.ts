// Tek satırlık başlığı kutusuna sığana kadar küçültür; en küçük boyda da sığmazsa alt satıra iner.
import { useLayoutEffect, useRef } from 'preact/hooks';

/** `full` boyda `needed` genişlik isteyen yazının `room` genişliğe sığan boyu; `wrap` ise satır kırılmalı. */
export function fitSize(full: number, needed: number, room: number, min: number): { size: number; wrap: boolean } {
  if (needed <= room || !needed) return { size: full, wrap: false };
  const size = Math.floor(full * (room / needed));
  return size >= min ? { size, wrap: false } : { size: Math.min(full, Math.round(min * 1.2)), wrap: true };
}

export function useFit<T extends HTMLElement>(text: string, min = 22) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const measure = () => {
      if (!alive) return;
      el.style.fontSize = '';
      el.style.whiteSpace = 'nowrap';
      const { size, wrap } = fitSize(parseFloat(getComputedStyle(el).fontSize), el.scrollWidth, el.clientWidth, min);
      el.style.fontSize = `${size}px`;
      el.style.whiteSpace = wrap ? 'normal' : 'nowrap';
    };
    measure();
    // Yazı tipi sonradan inerse genişlik değişir.
    void document.fonts?.ready.then(measure);
    const watch = new ResizeObserver(measure);
    watch.observe(el.parentElement!);
    return () => {
      alive = false;
      watch.disconnect();
    };
  }, [text, min]);
  return ref;
}

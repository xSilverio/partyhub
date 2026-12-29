import { useState } from 'preact/hooks';

const KEY = 'ph.textScale';
const MIN = 80;
const MAX = 180;

const read = () => {
  const n = Number(localStorage.getItem(KEY));
  return n >= MIN && n <= MAX ? n : 100;
};

/** TV yazı büyüklüğü (%); yalnızca bu ekranda saklanır. */
export function useTextSize() {
  const [size, setSize] = useState(read);
  const change = (next: number) => {
    const n = Math.min(MAX, Math.max(MIN, next));
    localStorage.setItem(KEY, String(n));
    setSize(n);
  };
  return [size, change] as const;
}

export function TextSizeControl({ size, change }: { size: number; change: (n: number) => void }) {
  return (
    <div class="card row nowrap volume">
      <button aria-label="Yazıları küçült" disabled={size <= MIN} onClick={() => change(size - 10)}>A−</button>
      <span class="grow center">Yazı boyutu %{size}</span>
      <button aria-label="Yazıları büyüt" disabled={size >= MAX} onClick={() => change(size + 10)}>A+</button>
    </div>
  );
}

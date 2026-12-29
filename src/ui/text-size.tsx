export const TEXT_MIN = 80;
export const TEXT_MAX = 180;
const KEY = 'ph.textScale';

/** Bu ekranda kayıtlı yazı büyüklüğü (%). */
export const textSize = () => {
  const n = Number(localStorage.getItem(KEY));
  return n >= TEXT_MIN && n <= TEXT_MAX ? n : 100;
};
export const saveTextSize = (n: number) => localStorage.setItem(KEY, String(n));

export function TextSizeControl({ size, change }: { size: number; change: (n: number) => void }) {
  return (
    <div class="card row nowrap volume tight">
      <button aria-label="Yazıları küçült" disabled={size <= TEXT_MIN} onClick={() => change(size - 10)}>A−</button>
      <span class="grow center">Yazı boyutu %{size}</span>
      <button aria-label="Yazıları büyüt" disabled={size >= TEXT_MAX} onClick={() => change(size + 10)}>A+</button>
    </div>
  );
}

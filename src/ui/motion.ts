// Hareket azaltma: cihazın ayarına uyulur; TV'de bu ekrana özel "yine de oynat" seçilebilir.
const KEY = 'ph.motion';

/** Cihazın kendisi hareketi azaltmak istiyor mu (ör. Windows'ta animasyon efektleri kapalı). */
export const deviceReduces = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const playsAnyway = () => localStorage.getItem(KEY) === 'full';
export const setPlaysAnyway = (on: boolean) => (on ? localStorage.setItem(KEY, 'full') : localStorage.removeItem(KEY));
export const reduceMotion = () => deviceReduces() && !playsAnyway();

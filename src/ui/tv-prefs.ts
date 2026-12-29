// TV tercihleri: kaynak parti durumudur (GM de değiştirir), ekran onu localStorage'a yansıtır.
import { useEffect } from 'preact/hooks';
import type { TvPrefs } from '../engine/state';
import { introEnabled, setIntroEnabled } from './scenes/intro';
import { previewVolume, setVolume, volume } from './scenes/sfx';
import { saveTextSize, textSize } from './text-size';

const DEVICE = 'ph.device';
const localDevice = () => (localStorage.getItem(DEVICE) === 'tablet' ? 'tablet' : 'computer');

export function useTvPrefs(tv: TvPrefs | undefined, command: (type: string, value: string) => void) {
  const prefs = {
    volume: tv?.volume ?? volume(),
    text: tv?.text ?? textSize(),
    device: tv?.device ?? localDevice(),
    intro: tv?.intro ?? introEnabled(),
  };
  const set = (key: keyof TvPrefs, value: number | string | boolean) =>
    command('tv_set', `${key}:${typeof value === 'boolean' ? (value ? 'on' : 'off') : value}`);

  // Partide henüz kayıtlı olmayan tercih bu ekrandan alınır; telefon güncel değeri görsün.
  useEffect(() => {
    if (!tv) return;
    for (const key of ['volume', 'text', 'device', 'intro'] as const) if (tv[key] === undefined) set(key, prefs[key]);
  }, [!!tv]);

  useEffect(() => {
    if (tv?.volume === undefined || tv.volume === volume()) return;
    setVolume(tv.volume);
    previewVolume();
  }, [tv?.volume]);
  useEffect(() => saveTextSize(prefs.text), [prefs.text]);
  useEffect(() => localStorage.setItem(DEVICE, prefs.device), [prefs.device]);
  useEffect(() => setIntroEnabled(prefs.intro), [prefs.intro]);

  return { ...prefs, set };
}

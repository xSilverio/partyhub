import type { HostState } from './state';

/** "anahtar:değer" biçimindeki TV tercihini doğrulayıp yazar. */
export function setTvPref(state: HostState, input: string): void {
  const [key, raw = ''] = input.split(':');
  const n = Number(raw);
  const tv = (state.tv ??= {});
  if (key === 'volume' && raw && n >= 0 && n <= 100) tv.volume = Math.round(n);
  else if (key === 'text' && n >= 80 && n <= 180) tv.text = Math.round(n);
  else if (key === 'device' && (raw === 'computer' || raw === 'tablet')) tv.device = raw;
  else if (key === 'intro' && (raw === 'on' || raw === 'off')) tv.intro = raw === 'on';
}

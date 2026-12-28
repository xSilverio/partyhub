// Sahne sesleri: her oyunun girişi için hazır tek parça kayıt (CC0 kayıtlar ve sentezle tasarlandı).
import type { ScoreKey } from '../../types';
import duel from './audio/duel.wav';
import iceBreaker from './audio/ice_breaker.wav';
import know from './audio/know.wav';
import mostLikely from './audio/most_likely.wav';
import nhie from './audio/nhie.wav';
import truthOrDare from './audio/truth_or_dare.wav';
import vampire from './audio/vampire.wav';

export const SOUNDS: Record<ScoreKey, string> = {
  ice_breaker: iceBreaker, truth_or_dare: truthOrDare, nhie, most_likely: mostLikely, vampire, know, duel,
};

const KEY = 'ph.sfx';
export const sfxEnabled = () => localStorage.getItem(KEY) !== 'off';
export const setSfxEnabled = (on: boolean) => localStorage.setItem(KEY, on ? 'on' : 'off');

let audio: AudioContext | undefined;
const loaded = new Map<ScoreKey, Promise<AudioBuffer | null>>();
// Tarayıcı, sayfaya dokunulmadan ses açtırmaz; ilk dokunuşta uyandır.
if (typeof window !== 'undefined') window.addEventListener('pointerdown', () => void audio?.resume(), true);

function load(ctx: AudioContext, game: ScoreKey) {
  let buffer = loaded.get(game);
  if (!buffer) {
    buffer = fetch(SOUNDS[game])
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((bytes) => ctx.decodeAudioData(bytes))
      // Yüklenemezse sahne sessiz oynar; sonraki sefer yeniden denenir.
      .catch(() => (loaded.delete(game), null));
    loaded.set(game, buffer);
  }
  return buffer;
}

const context = () => (typeof AudioContext === 'undefined' ? undefined : (audio ??= new AudioContext()));

/** Sesleri önceden indirir ki ilk sahne gecikmesin. */
export function preloadSounds() {
  const ctx = sfxEnabled() ? context() : undefined;
  if (ctx) for (const game of Object.keys(SOUNDS) as ScoreKey[]) void load(ctx, game);
}

/** Sahnenin sesini çalar; geç yüklenirse görüntüye yetişecek yerden başlar. Dönen işlev susturur. */
export function playSound(game: ScoreKey): () => void {
  const ctx = sfxEnabled() ? context() : undefined;
  if (!ctx) return () => {};
  void ctx.resume().catch(() => {});
  // Ses hâlâ kilitliyse çalma: kilit açılınca sonradan patlamasın.
  if (ctx.state !== 'running' && !navigator.userActivation?.hasBeenActive) return () => {};
  const asked = performance.now();
  const gain = ctx.createGain();
  let source: AudioBufferSourceNode | undefined, stopped = false;
  gain.gain.value = 0.7;
  gain.connect(ctx.destination);
  void load(ctx, game).then((buffer) => {
    const late = (performance.now() - asked) / 1000;
    if (stopped || !buffer || late >= buffer.duration) return;
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    source.start(0, late);
  });
  return () => {
    stopped = true;
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    source?.stop(ctx.currentTime + 0.2);
  };
}

// Sahne sesleri: her oyunun girişi için hazır tek parça kayıt (CC0 kayıtlar ve çip sesleri; tasarımı sfx/tasarim/sahne2.py).
import type { SceneKey as ScoreKey } from './pixel';
import duel from './audio/duel.mp3';
import iceBreaker from './audio/ice_breaker.mp3';
import know from './audio/know.mp3';
import mostLikely from './audio/most_likely.mp3';
import nhie from './audio/nhie.mp3';
import truthOrDare from './audio/truth_or_dare.mp3';
import vampire from './audio/vampire.mp3';
import lookalike from './audio/lookalike.mp3';
import whowrote from './audio/whowrote.mp3';
import taboo from './audio/taboo.mp3';
import wavelength from './audio/wavelength.mp3';
import charades from './audio/charades.mp3';
import twotruths from './audio/twotruths.mp3';
import estate from './audio/estate.mp3';
import dice from './audio/tahta/dice.mp3';
import step from './audio/tahta/step.mp3';
import gain from './audio/tahta/gain.mp3';
import pay from './audio/tahta/pay.mp3';
import card from './audio/tahta/card.mp3';
import luck from './audio/tahta/luck.mp3';
import jail from './audio/tahta/jail.mp3';
import build from './audio/tahta/build.mp3';
import win from './audio/tahta/win.mp3';

export const SOUNDS: Record<ScoreKey, string> = {
  ice_breaker: iceBreaker, truth_or_dare: truthOrDare, nhie, most_likely: mostLikely, vampire, know, duel,
  lookalike, whowrote, taboo, wavelength, charades, twotruths, estate,
};

/** Mahalle Kimin? tahtasının oyun içi sesleri. */
export const EFFECTS = { dice, step, gain, pay, card, luck, jail, build, win };
export type Effect = keyof typeof EFFECTS;

const KEY = 'ph.sfx.volume';
/** Sahne sesi düzeyi, 0 (kapalı) – 100. */
export function volume(): number {
  const saved = localStorage.getItem(KEY);
  // Eski "Sahne sesleri" kutusu kapatılmışsa kapalı kalsın.
  if (saved === null) return localStorage.getItem('ph.sfx') === 'off' ? 0 : 70;
  return clampVolume(Number(saved));
}
const clampVolume = (v: number) => (Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : 70);
/** Düzeyi saklar ve çalmakta olan sese de hemen uygular. */
export function setVolume(next: number): number {
  const level = clampVolume(next);
  localStorage.setItem(KEY, String(level));
  if (audio && master) master.gain.setTargetAtTime(level / 100, audio.currentTime, 0.02);
  return level;
}

let audio: AudioContext | undefined;
/** Bütün sahne seslerinin geçtiği düzey düğmesi. */
let master: GainNode | undefined;
const loaded = new Map<string, Promise<AudioBuffer | null>>();
// Tarayıcı, sayfaya dokunulmadan ses açtırmaz; ilk dokunuşta uyandır.
if (typeof window !== 'undefined') window.addEventListener('pointerdown', () => void audio?.resume(), true);

function load(ctx: AudioContext, url: string) {
  let buffer = loaded.get(url);
  if (!buffer) {
    buffer = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((bytes) => ctx.decodeAudioData(bytes))
      // Yüklenemezse sahne sessiz oynar; sonraki sefer yeniden denenir.
      .catch(() => (loaded.delete(url), null));
    loaded.set(url, buffer);
  }
  return buffer;
}

function context() {
  if (typeof AudioContext === 'undefined') return undefined;
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.gain.value = volume() / 100;
    master.connect(audio.destination);
  }
  return audio;
}

/** Sesleri önceden indirir ki ilk sahne gecikmesin. */
export function preloadSounds() {
  const ctx = context();
  if (ctx) for (const url of Object.values(SOUNDS)) void load(ctx, url);
}
export function loadEffects() {
  const ctx = context();
  if (ctx) for (const url of Object.values(EFFECTS)) void load(ctx, url);
}

/** Kısa oyun sesi; yüklenmemişse ya da ses kilitliyse gecikmeli çalmaz, atlanır. */
export function playEffect(name: Effect) {
  const ctx = volume() ? context() : undefined;
  if (!ctx) return;
  const at = performance.now();
  void load(ctx, EFFECTS[name]).then((buffer) => {
    if (!buffer || ctx.state !== 'running' || performance.now() - at > 150) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(master!);
    source.start();
  });
}

/**
 * Düzeyi duyurmak için kısa bir "ding": sahne sesleriyle aynı düğmeden geçer,
 * tepe yüksekliği de onlarınkine yakındır. Kapalıyken duyulmaz.
 */
export function previewVolume() {
  const ctx = volume() ? context() : undefined;
  if (!ctx) return;
  void ctx.resume().catch(() => {});
  const at = ctx.currentTime + 0.05;
  for (const [hz, delay] of [[784, 0], [1175, 0.09]] as const) {
    const tone = ctx.createOscillator(), shape = ctx.createGain();
    tone.type = 'triangle';
    tone.frequency.value = hz;
    shape.gain.setValueAtTime(0.0001, at + delay);
    shape.gain.exponentialRampToValueAtTime(0.5, at + delay + 0.01);
    shape.gain.exponentialRampToValueAtTime(0.0001, at + delay + 0.3);
    tone.connect(shape).connect(master!);
    tone.start(at + delay);
    tone.stop(at + delay + 0.32);
  }
}

/** Sahnenin sesini çalar; geç yüklenirse görüntüye yetişecek yerden başlar. Dönen işlev susturur. */
export function playSound(game: ScoreKey): () => void {
  const ctx = volume() ? context() : undefined;
  if (!ctx) return () => {};
  void ctx.resume().catch(() => {});
  // Ses hâlâ kilitliyse çalma: kilit açılınca sonradan patlamasın.
  if (ctx.state !== 'running' && !navigator.userActivation?.hasBeenActive) return () => {};
  const asked = performance.now();
  const gain = ctx.createGain();
  let source: AudioBufferSourceNode | undefined, stopped = false;
  gain.connect(master!);
  void load(ctx, SOUNDS[game]).then((buffer) => {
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

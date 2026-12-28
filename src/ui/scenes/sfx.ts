// Sahne sesleri: hazır dosya yok, hepsi Web Audio ile o anda üretilir.
export type Sfx =
  | 'whoosh' | 'hit' | 'iceBreak' | 'crack' | 'glass' | 'rise' | 'screech' | 'bite' | 'tick' | 'ding'
  | 'splash' | 'bubbles' | 'pop' | 'slap' | 'squeak' | 'fanfare' | 'sparkle' | 'heartbeat' | 'clang' | 'slash';

/** Sahnenin başından itibaren saniye ve çalınacak ses. */
export type Cue = readonly [number, Sfx];

interface Out {
  ctx: BaseAudioContext;
  dest: AudioNode;
  noise: AudioBuffer;
}

/** Üstel sönen zarf: tıklama olmasın diye kısa bir yükselişle başlar. */
function envelope(o: Out, at: number, dur: number, gain: number, attack = .005) {
  const g = o.ctx.createGain();
  g.gain.setValueAtTime(.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + attack);
  g.gain.exponentialRampToValueAtTime(.0001, at + dur);
  g.connect(o.dest);
  return g;
}

function tone(o: Out, at: number, dur: number, from: number, to: number, type: OscillatorType, gain: number, attack?: number) {
  const osc = o.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + dur);
  osc.connect(envelope(o, at, dur, gain, attack));
  osc.start(at);
  osc.stop(at + dur + .05);
}

function hiss(o: Out, at: number, dur: number, type: BiquadFilterType, from: number, to: number, gain: number, q = 1, attack?: number) {
  const src = o.ctx.createBufferSource(), filter = o.ctx.createBiquadFilter();
  src.buffer = o.noise;
  src.loop = true;
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + dur);
  src.connect(filter).connect(envelope(o, at, dur, gain, attack));
  src.start(at);
  src.stop(at + dur + .05);
}

/** Cam/buz tınısı: kısa, tiz ve dağınık çınlamalar. */
function chimes(o: Out, at: number, count: number, spread: number, base: number, gain: number) {
  for (let i = 0; i < count; i++) {
    const k = (i * .618) % 1, f = base * (1 + ((i * .371) % 1) * 1.6);
    tone(o, at + k * spread, .08 + k * .14, f, f * .96, 'triangle', gain);
  }
}

const VOICES: Record<Sfx, (o: Out, t: number) => void> = {
  whoosh: (o, t) => hiss(o, t, .4, 'bandpass', 300, 2600, .5, 2, .2),
  hit: (o, t) => {
    tone(o, t, .3, 180, 40, 'sine', .9);
    hiss(o, t, .12, 'lowpass', 2400, 300, .6);
    tone(o, t, .09, 1800, 1500, 'square', .12);
  },
  iceBreak: (o, t) => {
    hiss(o, t, .35, 'highpass', 2000, 4000, .45);
    chimes(o, t, 14, .25, 1900, .14);
  },
  crack: (o, t) => {
    for (let i = 0; i < 5; i++) hiss(o, t + i * .045, .05, 'highpass', 3000 + i * 500, 2500, .7 - i * .1);
    tone(o, t, .12, 2600, 700, 'square', .1);
  },
  glass: (o, t) => {
    hiss(o, t, .7, 'highpass', 4500, 1500, .5);
    chimes(o, t, 30, .8, 2200, .12);
    tone(o, t, .25, 140, 50, 'sine', .4);
  },
  rise: (o, t) => {
    tone(o, t, 1.5, 55, 110, 'sawtooth', .22, .9);
    tone(o, t, 1.5, 58, 117, 'sawtooth', .18, .9);
  },
  screech: (o, t) => {
    tone(o, t, .45, 500, 1700, 'sawtooth', .25, .05);
    tone(o, t, .45, 523, 1820, 'square', .1, .05);
    hiss(o, t, .45, 'bandpass', 800, 4000, .35, 3, .25);
  },
  bite: (o, t) => {
    tone(o, t, .28, 130, 35, 'square', .5);
    hiss(o, t, .09, 'bandpass', 1500, 600, .9, 1.5);
    hiss(o, t + .07, .14, 'lowpass', 900, 150, .8);
    tone(o, t + .28, .3, 220, 60, 'sine', .45, .03);
  },
  tick: (o, t) => tone(o, t, .045, 1100, 900, 'square', .14),
  ding: (o, t) => {
    tone(o, t, .6, 1318, 1318, 'triangle', .35);
    tone(o, t + .08, .6, 1976, 1976, 'triangle', .22);
  },
  splash: (o, t) => {
    hiss(o, t, .55, 'lowpass', 3500, 250, .65);
    tone(o, t, .2, 260, 70, 'sine', .5);
  },
  bubbles: (o, t) => {
    for (let i = 0; i < 9; i++) {
      const f = 280 + ((i * .618) % 1) * 420;
      tone(o, t + i * .11, .1, f, f * 2.1, 'sine', .22);
    }
  },
  pop: (o, t) => tone(o, t, .1, 320, 950, 'square', .2),
  slap: (o, t) => {
    hiss(o, t, .14, 'bandpass', 1400, 700, 1, .8);
    tone(o, t, .2, 160, 60, 'sine', .7);
  },
  squeak: (o, t) => {
    tone(o, t, .28, 900, 1500, 'triangle', .2, .05);
    tone(o, t + .32, .3, 1500, 800, 'triangle', .18, .05);
  },
  fanfare: (o, t) => [523, 659, 784, 1047].forEach((f, i) => tone(o, t + i * .09, i === 3 ? .45 : .12, f, f, 'square', .14)),
  sparkle: (o, t) => [1568, 1976, 2349, 2794, 3136, 3951].forEach((f, i) => tone(o, t + i * .07, .22, f, f, 'triangle', .16)),
  heartbeat: (o, t) => {
    tone(o, t, .14, 90, 45, 'sine', .8);
    tone(o, t + .17, .12, 75, 40, 'sine', .55);
  },
  clang: (o, t) => {
    for (const [f, g] of [[820, .25], [1367, .18], [2233, .14], [3391, .1]] as const) tone(o, t, .7, f, f * .99, 'square', g * .6);
    hiss(o, t, .12, 'highpass', 3000, 5000, .6);
  },
  slash: (o, t) => {
    hiss(o, t, .22, 'bandpass', 6000, 900, .8, 3);
    tone(o, t, .18, 2400, 500, 'sawtooth', .14);
  },
};

/** Sesleri `start` anına göre sıraya koyar; çevrimdışı bağlamda da çalışır. */
export function schedule(ctx: BaseAudioContext, dest: AudioNode, cues: readonly Cue[], start: number) {
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  for (const [at, name] of cues) VOICES[name]({ ctx, dest, noise }, start + at);
}

/** Sesler gözden geçirilene kadar kapalı: ayar gizlenir, hiçbir şey çalmaz. */
export const SFX_READY = false;

const KEY = 'ph.sfx';
export const sfxEnabled = () => localStorage.getItem(KEY) !== 'off';
export const setSfxEnabled = (on: boolean) => localStorage.setItem(KEY, on ? 'on' : 'off');

let audio: AudioContext | undefined;
// Tarayıcı, sayfaya dokunulmadan ses açtırmaz; ilk dokunuşta uyandır.
if (typeof window !== 'undefined') window.addEventListener('pointerdown', () => void audio?.resume(), true);

/** Sahne seslerini çalar; dönen işlev hepsini susturur. */
export function playCues(cues: readonly Cue[]): () => void {
  if (!SFX_READY || !sfxEnabled() || typeof AudioContext === 'undefined') return () => {};
  audio ??= new AudioContext();
  const ctx = audio;
  void ctx.resume().catch(() => {});
  // Ses hâlâ kilitliyse sıraya koyma: sonradan hepsi birden patlamasın.
  if (ctx.state !== 'running' && !navigator.userActivation?.hasBeenActive) return () => {};
  const master = ctx.createGain(), limit = ctx.createDynamicsCompressor();
  master.gain.value = .5;
  master.connect(limit).connect(ctx.destination);
  schedule(ctx, master, cues, ctx.currentTime + .03);
  return () => {
    master.gain.setTargetAtTime(0, ctx.currentTime, .03);
    setTimeout(() => limit.disconnect(), 250);
  };
}

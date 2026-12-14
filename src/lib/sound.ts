// Every sound on the site is synthesised here with the Web Audio API: no audio files to load.

export type SoundState = 'off' | 'waiting' | 'on';
export type SoundName = 'step' | 'swish' | 'whoosh' | 'chime' | 'pop' | 'boing' | 'tick' | 'thud' | 'chuckle';
export type PlayOptions = { level?: number; pan?: number; delay?: number; pitch?: number };

const KEY = 'bk-sound';
const GESTURES = ['pointerdown', 'touchend', 'keydown'] as const;

let ctx: AudioContext | null = null;
let master: GainNode;
let noise: AudioBuffer;
let pad: { filter: BiquadFilterNode; gain: GainNode } | null = null;
let wind: { filter: BiquadFilterNode; gain: GainNode } | null = null;
let enabled = readPref() === 'on';
let state: SoundState = enabled ? 'waiting' : 'off';
let lastAmbient = 0;
const listeners = new Set<(s: SoundState) => void>();
const lastPlayed = new Map<SoundName, number>();
const MIN_GAP: Partial<Record<SoundName, number>> = { step: 0.09, swish: 0.25, pop: 0.2, tick: 0.03, chuckle: 0.8 };

function readPref(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function writePref(on: boolean) {
  try {
    window.localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* private mode: the choice just isn't remembered */
  }
}

function setState(next: SoundState) {
  if (next === state) return;
  state = next;
  listeners.forEach((f) => f(state));
}

function build(): boolean {
  if (ctx) return true;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  ctx.onstatechange = sync;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 6;
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(comp).connect(ctx.destination);

  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  // Ambient bed: a soft open fifth chord, plus air that rises as you walk.
  const padFilter = ctx.createBiquadFilter();
  padFilter.type = 'lowpass';
  padFilter.frequency.value = 800;
  padFilter.Q.value = 0.6;
  const padGain = ctx.createGain();
  padGain.gain.value = 0.035;
  padFilter.connect(padGain).connect(master);
  [98, 146.83, 196, 293.66].forEach((f, i) => {
    const o = ctx!.createOscillator();
    o.type = i % 2 ? 'triangle' : 'sine';
    o.frequency.value = f;
    o.detune.value = (i - 1.5) * 4;
    const g = ctx!.createGain();
    g.gain.value = [0.5, 0.28, 0.22, 0.12][i];
    o.connect(g).connect(padFilter);
    o.start();
  });
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 140;
  lfo.connect(lfoGain).connect(padFilter.frequency);
  lfo.start();
  pad = { filter: padFilter, gain: padGain };

  const air = ctx.createBufferSource();
  air.buffer = noise;
  air.loop = true;
  const airFilter = ctx.createBiquadFilter();
  airFilter.type = 'bandpass';
  airFilter.frequency.value = 450;
  airFilter.Q.value = 0.6;
  const airGain = ctx.createGain();
  airGain.gain.value = 0.006;
  air.connect(airFilter).connect(airGain).connect(master);
  air.start();
  wind = { filter: airFilter, gain: airGain };
  return true;
}

function sync() {
  if (!enabled) return setState('off');
  setState(ctx && ctx.state === 'running' ? 'on' : 'waiting');
}

function fade(to: number, secs = 0.6) {
  if (!ctx) return;
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(master.gain.value, t);
  master.gain.linearRampToValueAtTime(to, t + secs);
}

/** Call from a click or key press: browsers only start audio after one. */
function unlock() {
  enabled = true;
  writePref(true);
  if (!build() || !ctx) return sync();
  ctx.resume().then(() => {
    fade(0.9, 1.2);
    sync();
  }, sync);
  sync();
}

function setEnabled(on: boolean) {
  if (on) return unlock();
  enabled = false;
  writePref(false);
  fade(0, 0.25);
  if (ctx) window.setTimeout(() => !enabled && ctx?.suspend(), 300);
  sync();
}

let installed = false;
/** Starts sound on the first gesture when the visitor chose it on an earlier visit. */
function install() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  const onGesture = (e: Event) => {
    if ((e.target as Element | null)?.closest?.('[data-declines-sound]')) return;
    if (enabled && state !== 'on') unlock();
  };
  GESTURES.forEach((g) => window.addEventListener(g, onGesture, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !enabled) return;
    if (document.hidden) ctx.suspend();
    else ctx.resume().then(sync);
  });
}

// ───────────────────────────────── voices

function out(pan: number) {
  const p = ctx!.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  p.connect(master);
  return p;
}

function tone(type: OscillatorType, from: number, to: number, at: number, dur: number, level: number, dest: AudioNode, attack = 0.004) {
  const o = ctx!.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, to), at + dur);
  const g = ctx!.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(level, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(dest);
  o.start(at);
  o.stop(at + dur + 0.05);
}

function hiss(type: BiquadFilterType, from: number, to: number, at: number, dur: number, level: number, dest: AudioNode, q = 0.8, attack = 0.01) {
  const s = ctx!.createBufferSource();
  s.buffer = noise;
  s.loop = true;
  const f = ctx!.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, at);
  f.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + dur);
  const g = ctx!.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(level, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  s.connect(f).connect(g).connect(dest);
  s.start(at, Math.random() * 0.8);
  s.stop(at + dur + 0.05);
}

const VOICES: Record<SoundName, (at: number, level: number, dest: AudioNode, pitch: number) => void> = {
  // Nib's little wooden feet.
  step: (at, l, d, p) => {
    tone('triangle', 620 * p, 380 * p, at, 0.05, 0.22 * l, d);
    hiss('bandpass', 2400, 900, at, 0.04, 0.05 * l, d, 1.2, 0.002);
  },
  // Air brushing past an arch.
  swish: (at, l, d) => hiss('bandpass', 500, 1600, at, 0.32, 0.05 * l, d, 0.9, 0.12),
  // Page transitions.
  whoosh: (at, l, d) => {
    hiss('bandpass', 260, 2600, at, 0.55, 0.16 * l, d, 0.7, 0.22);
    tone('sine', 140, 70, at + 0.1, 0.5, 0.06 * l, d, 0.15);
  },
  chime: (at, l, d, p) => {
    [659.25, 987.77, 1318.5].forEach((f, i) => tone('sine', f * p, f * p, at + i * 0.07, 1.3 - i * 0.2, 0.09 * l, d, 0.006));
  },
  // A speech bubble appearing.
  pop: (at, l, d, p) => tone('sine', 480 * p, 940 * p, at, 0.1, 0.13 * l, d),
  // Nib's jump, then a tiny laugh.
  boing: (at, l, d) => {
    const o = ctx!.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(200, at);
    o.frequency.exponentialRampToValueAtTime(720, at + 0.22);
    o.frequency.exponentialRampToValueAtTime(320, at + 0.5);
    const vib = ctx!.createOscillator();
    vib.frequency.value = 22;
    const vg = ctx!.createGain();
    vg.gain.value = 18;
    vib.connect(vg).connect(o.frequency);
    const g = ctx!.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.16 * l, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.55);
    o.connect(g).connect(d);
    o.start(at);
    vib.start(at);
    o.stop(at + 0.6);
    vib.stop(at + 0.6);
    [1040, 1240, 1120].forEach((f, i) => tone('triangle', f, f * 0.86, at + 0.5 + i * 0.075, 0.06, 0.06 * l, d));
  },
  // Bala's short laugh: three breathy, falling "ha"s.
  chuckle: (at, l, d) => {
    [0, 0.15, 0.29].forEach((t, i) => {
      const f = 300 - i * 26;
      tone('triangle', f, f * 0.82, at + t, 0.11, 0.1 * l * (1 - i * 0.18), d, 0.012);
      tone('sine', f * 2.6, f * 2.1, at + t, 0.09, 0.03 * l, d, 0.01);
      hiss('bandpass', 1700, 900, at + t, 0.1, 0.05 * l, d, 1.1, 0.008);
    });
  },
  tick: (at, l, d, p) => tone('triangle', 2100 * p, 1500 * p, at, 0.035, 0.06 * l, d, 0.002),
  // Stepping through the door.
  thud: (at, l, d) => {
    tone('sine', 110, 46, at, 0.6, 0.22 * l, d, 0.006);
    hiss('lowpass', 900, 120, at, 0.35, 0.08 * l, d, 0.5, 0.004);
  },
};

function play(name: SoundName, opts: PlayOptions = {}) {
  if (state !== 'on' || !ctx) return;
  const now = ctx.currentTime;
  const gap = MIN_GAP[name] ?? 0;
  if (gap && now - (lastPlayed.get(name) ?? -1) < gap) return;
  lastPlayed.set(name, now);
  VOICES[name](now + (opts.delay ?? 0) + 0.005, opts.level ?? 1, out(opts.pan ?? 0), opts.pitch ?? 1);
}

/** Day/night colour and walking speed shape the ambient bed. */
function ambient(dark: number, speed: number) {
  if (state !== 'on' || !ctx || !pad || !wind) return;
  const now = ctx.currentTime;
  if (now - lastAmbient < 0.1) return;
  lastAmbient = now;
  const move = Math.min(1, Math.abs(speed) / 40);
  pad.filter.frequency.setTargetAtTime(900 - dark * 460, now, 0.8);
  pad.gain.gain.setTargetAtTime(0.03 + dark * 0.015, now, 1.2);
  wind.gain.gain.setTargetAtTime(0.006 + move * 0.05, now, 0.25);
  wind.filter.frequency.setTargetAtTime(420 + move * 900, now, 0.3);
}

export const sound = {
  get state() {
    return state;
  },
  /** True when the visitor has never chosen, so the preloader should ask. */
  get undecided() {
    return readPref() === null;
  },
  subscribe(f: (s: SoundState) => void) {
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  },
  install,
  unlock,
  setEnabled,
  toggle() {
    setEnabled(state === 'off');
  },
  play,
  ambient,
};

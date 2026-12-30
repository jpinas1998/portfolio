export type Wave = 'sine' | 'triangle' | 'square' | 'sawtooth' | 'pulse25' | 'pulse12';

export interface Instrument {
  wave: Wave;
  gain: number;
  attack: number;
  /** Time constant of the way down to the sustained level, in seconds. */
  decay: number;
  /** Level while the note is held, from 0 to 1. */
  sustain: number;
  release: number;
  /** Low-pass filter that closes from the first frequency to the second. */
  filter?: readonly [open: number, closed: number];
  /** Second oscillator: near 1 it thickens the sound, at 2 it adds an octave. */
  partner?: readonly [ratio: number, gain: number];
  /** In cents. It comes in late, like a player's. */
  vibrato?: number;
  pan?: number;
  /** How much goes to the echo, from 0 to 1. */
  echo?: number;
}

export const INSTRUMENTS = {
  chip: { wave: 'pulse25', gain: 0.135, attack: 0.004, decay: 0.12, sustain: 0.6, release: 0.03, partner: [1.004, 0.5], vibrato: 14, echo: 0.3 },
  square: { wave: 'square', gain: 0.13, attack: 0.004, decay: 0.08, sustain: 0.35, release: 0.03, filter: [4200, 1800], pan: 0.35, echo: 0.35 },
  thin: { wave: 'pulse12', gain: 0.14, attack: 0.003, decay: 0.07, sustain: 0.15, release: 0.04, filter: [5200, 2400], pan: -0.4, echo: 0.3 },
  flute: { wave: 'triangle', gain: 0.125, attack: 0.045, decay: 0.3, sustain: 0.8, release: 0.09, partner: [2, 0.12], vibrato: 18, echo: 0.45 },
  bell: { wave: 'sine', gain: 0.115, attack: 0.003, decay: 0.35, sustain: 0.05, release: 0.25, partner: [3.01, 0.22], pan: 0.3, echo: 0.5 },
  keys: { wave: 'triangle', gain: 0.085, attack: 0.008, decay: 0.5, sustain: 0.35, release: 0.12, partner: [2.002, 0.3], filter: [2600, 900], pan: -0.15, echo: 0.2 },
  piano: { wave: 'sawtooth', gain: 0.125, attack: 0.002, decay: 0.11, sustain: 0.12, release: 0.05, filter: [5200, 1100], partner: [2, 0.8], pan: -0.25, echo: 0.12 },
  tres: { wave: 'pulse12', gain: 0.19, attack: 0.002, decay: 0.09, sustain: 0.08, release: 0.05, filter: [4800, 1500], partner: [2.003, 0.6], pan: 0.35, echo: 0.2 },
  trumpet: { wave: 'sawtooth', gain: 0.13, attack: 0.022, decay: 0.16, sustain: 0.7, release: 0.05, filter: [3400, 2100], vibrato: 16, echo: 0.22 },
  pluck: { wave: 'sawtooth', gain: 0.115, attack: 0.002, decay: 0.09, sustain: 0.05, release: 0.05, filter: [3800, 700], pan: -0.35, echo: 0.4 },
  pad: { wave: 'sawtooth', gain: 0.032, attack: 0.16, decay: 0.5, sustain: 0.8, release: 0.28, filter: [900, 1300], partner: [1.006, 0.9], echo: 0.1 },
  stab: { wave: 'pulse25', gain: 0.075, attack: 0.004, decay: 0.09, sustain: 0.25, release: 0.04, filter: [3200, 1200], pan: -0.2, echo: 0.2 },
  bass: { wave: 'triangle', gain: 0.19, attack: 0.004, decay: 0.2, sustain: 0.7, release: 0.03, partner: [2, 0.16] },
  upright: { wave: 'triangle', gain: 0.24, attack: 0.008, decay: 0.24, sustain: 0.35, release: 0.05, partner: [2, 0.22] },
  growl: { wave: 'sawtooth', gain: 0.19, attack: 0.004, decay: 0.12, sustain: 0.55, release: 0.03, filter: [1500, 420], partner: [0.5, 0.5] },
} as const satisfies Record<string, Instrument>;

export type InstrumentId = keyof typeof INSTRUMENTS;

type Filter = 'lowpass' | 'bandpass' | 'highpass';

/** A short sound that slides between two frequencies. With a filter name instead of a wave, it is made of noise. */
export type Layer = readonly [source: Wave | Filter, from: number, to: number, seconds: number, gain: number, at?: number];

export const isNoise = (source: Wave | Filter): source is Filter => source.endsWith('pass');

export const DRUMS = {
  kick: [['sine', 155, 44, 0.17, 0.62], ['highpass', 2500, 2500, 0.012, 0.12]],
  snare: [['triangle', 230, 150, 0.08, 0.26], ['highpass', 1700, 1900, 0.13, 0.26]],
  clap: [['bandpass', 1500, 1500, 0.02, 0.3], ['bandpass', 1500, 1500, 0.02, 0.3, 0.013], ['bandpass', 1600, 1300, 0.12, 0.34, 0.026]],
  rim: [['triangle', 830, 790, 0.035, 0.24], ['bandpass', 2400, 2400, 0.02, 0.12]],
  hat: [['highpass', 8200, 8200, 0.035, 0.13]],
  open: [['highpass', 7200, 7200, 0.17, 0.11]],
  ride: [['highpass', 6400, 7000, 0.22, 0.06], ['square', 3270, 3270, 0.05, 0.012]],
  crash: [['highpass', 4800, 4200, 0.9, 0.14]],
  shaker: [['bandpass', 6400, 7200, 0.05, 0.13]],
  tom: [['sine', 185, 92, 0.2, 0.45]],
  floortom: [['sine', 120, 58, 0.26, 0.55]],
  clave: [['sine', 2480, 2470, 0.055, 0.24], ['triangle', 1240, 1235, 0.03, 0.08]],
  conga: [['sine', 222, 205, 0.18, 0.36], ['bandpass', 950, 700, 0.02, 0.1]],
  tumba: [['sine', 166, 152, 0.24, 0.4], ['bandpass', 700, 500, 0.02, 0.08]],
  slap: [['bandpass', 1900, 1300, 0.045, 0.26], ['triangle', 345, 310, 0.05, 0.14]],
  cowbell: [['square', 562, 560, 0.12, 0.055], ['square', 845, 842, 0.1, 0.05]],
  guiro: [['bandpass', 3800, 5400, 0.1, 0.07]],
  anvil: [['square', 1180, 1172, 0.08, 0.035], ['triangle', 1790, 1780, 0.16, 0.06]],
  piston: [['bandpass', 1300, 420, 0.08, 0.2], ['highpass', 4200, 7200, 0.14, 0.045, 0.05]],
} as const satisfies Record<string, readonly Layer[]>;

export type DrumId = keyof typeof DRUMS;

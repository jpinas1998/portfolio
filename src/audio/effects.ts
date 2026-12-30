import type { Layer } from './instruments';

export const EFFECTS = {
  step: [['bandpass', 760, 460, 0.03, 0.09], ['sine', 150, 95, 0.035, 0.08]],
  jump: [['pulse25', 250, 610, 0.13, 0.13]],
  land: [['lowpass', 720, 220, 0.06, 0.16], ['sine', 135, 62, 0.08, 0.2]],
  stomp: [['square', 320, 85, 0.1, 0.12], ['lowpass', 1900, 320, 0.09, 0.2], ['sine', 480, 960, 0.08, 0.12, 0.06]],
  hurt: [['sawtooth', 330, 112, 0.22, 0.12], ['square', 312, 105, 0.22, 0.06]],
  crate: [['triangle', 190, 90, 0.07, 0.3], ['lowpass', 1400, 500, 0.05, 0.16], ['pulse25', 523, 523, 0.07, 0.08, 0.06], ['pulse25', 784, 784, 0.16, 0.08, 0.12]],
  rope: [['bandpass', 620, 2300, 0.09, 0.12], ['highpass', 5200, 5200, 0.018, 0.08, 0.08]],
  effort: [['triangle', 128, 176, 0.06, 0.2], ['lowpass', 560, 320, 0.05, 0.12]],
  lift: [['triangle', 92, 184, 0.28, 0.24], ['bandpass', 320, 980, 0.24, 0.07]],
  rep: [['pulse25', 659, 659, 0.07, 0.1], ['pulse25', 988, 988, 0.2, 0.11, 0.065], ['sine', 1976, 1970, 0.25, 0.05, 0.065]],
  'no-rep': [['square', 156, 150, 0.11, 0.09], ['square', 117, 108, 0.22, 0.1, 0.13]],
  slide: [['bandpass', 420, 900, 0.16, 0.2], ['sawtooth', 70, 96, 0.14, 0.08]],
  whoosh: [['bandpass', 380, 4200, 0.2, 0.34], ['highpass', 2600, 7000, 0.16, 0.1, 0.03], ['sine', 180, 620, 0.16, 0.12]],
  cue: [['triangle', 880, 880, 0.08, 0.22], ['sine', 1760, 1760, 0.06, 0.06]],
  achievement: [['pulse25', 523, 523, 0.1, 0.09], ['pulse25', 659, 659, 0.1, 0.09, 0.09], ['pulse25', 784, 784, 0.1, 0.09, 0.18], ['pulse25', 1047, 1047, 0.5, 0.09, 0.27], ['triangle', 659, 659, 0.5, 0.12, 0.27], ['triangle', 784, 784, 0.5, 0.12, 0.27]],
  secret: [622, 740, 554, 932, 1109, 1245].map((hz, index): Layer => ['triangle', hz, hz, index === 5 ? 0.6 : 0.16, 0.18, index * 0.1]),
  finish: [['pulse25', 392, 392, 0.12, 0.1], ['pulse25', 523, 523, 0.12, 0.1, 0.14], ['pulse25', 659, 659, 0.12, 0.1, 0.28], ['pulse25', 784, 784, 0.3, 0.11, 0.42], ['pulse25', 659, 659, 0.12, 0.09, 0.7], ['pulse25', 784, 784, 0.9, 0.08, 0.84], ['triangle', 1047, 1047, 1, 0.12, 0.84], ['triangle', 262, 262, 1, 0.17, 0.84]],
  key: [['bandpass', 2700, 1800, 0.018, 0.14], ['triangle', 420, 360, 0.02, 0.06]],
  click: [['triangle', 680, 540, 0.04, 0.18]],
  warning: [['square', 466, 466, 0.07, 0.07], ['square', 440, 440, 0.09, 0.07, 0.1]],
  thud: [['sine', 92, 36, 0.22, 0.42], ['lowpass', 520, 95, 0.18, 0.3]],
  'monolith-hit': [['square', 430, 138, 0.14, 0.12], ['sine', 185, 60, 0.18, 0.34], ['bandpass', 1900, 620, 0.12, 0.2]],
  'monolith-broken': [['sine', 95, 26, 0.6, 0.45], ['lowpass', 2400, 90, 0.6, 0.32], ['pulse25', 523, 523, 0.1, 0.08, 0.3], ['pulse25', 659, 659, 0.1, 0.08, 0.38], ['pulse25', 784, 784, 0.1, 0.08, 0.46], ['pulse25', 1047, 1047, 0.45, 0.09, 0.54]],
} as const satisfies Record<string, readonly Layer[]>;

export type EffectId = keyof typeof EFFECTS;

/** What the character walks on, in semitones over the floor: wood knocks. */
export const SURFACE_PITCH: Record<string, number> = { crate: 6 };

/** Effects that change with the ground. */
export const GROUND_EFFECTS: ReadonlySet<string> = new Set<EffectId>(['step', 'land']);

/** Semitones of chance, so that what repeats all the time never sounds stamped. */
export const WOBBLE: Partial<Record<EffectId, number>> = { step: 3, key: 4, rope: 1, effort: 2 };

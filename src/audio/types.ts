import type { DrumId, InstrumentId } from './instruments';

/** Songs the game asks for by name. A song file named after a new scenery plays there without being listed here. */
export type SongId = 'gym' | 'solar' | 'depot' | 'forest' | 'havana' | 'rooftop';

/** Volumes go from 0 to 1. */
export interface SoundSettings {
  muted: boolean;
  music: number;
  effects: number;
}

/** 0 walking around, 1 a workout, 2 everything playing. */
export type Intensity = 0 | 1 | 2;

export type VoiceId = 'lead' | 'answer' | 'comp' | 'arp' | 'bass';

/** Every `+` in front of a voice or a drum is the intensity it needs to join in. */
type Layered<Name extends string> = Name | `+${Name}` | `++${Name}`;

export type Section = {
  /** One or more chords per bar: `Am | F G`. */
  chords: string;
  /** One drum per line: `+hat x.x.x.x.x.x.x.x.`, where X is loud, x normal and o soft. */
  drums: string;
} & Partial<Record<Layered<VoiceId>, string>>;

/**
 * A song written as text. Bars are split by `|` and `%` repeats the bar before. Inside a bar the tokens share
 * the time evenly: `a4` is a note, `-` holds it, `.` is silence, `5` is the fifth of the chord, `>1` the root of the
 * chord to come and `x` the whole chord. `~` marks a passing note, the only kind allowed out of the scale.
 */
export interface Song {
  bpm: number;
  scale: string;
  /** How late off-beats come, in sixteenths. */
  swing?: number;
  /** Evens out the loudness between songs. */
  gain: number;
  /** Echo delay, in sixteenths. */
  echo: number;
  instruments: Partial<Record<VoiceId, InstrumentId>>;
  /** Sections in playing order: `A B A C`. */
  order: string;
  sections: Record<string, Section>;
}

export const defineSong = (song: Song): Song => song;

export interface ScoreEvent {
  /** What plays: an instrument with its notes, or a drum. */
  instrument?: InstrumentId;
  drum?: DrumId;
  voice: VoiceId | 'drums';
  /** MIDI notes. */
  notes: readonly number[];
  /** Sixteenths it lasts. */
  length: number;
  velocity: number;
  level: Intensity;
  passing: boolean;
}

/** A song ready to play: what starts on every sixteenth. */
export interface Score {
  stepTime: number;
  swing: number;
  gain: number;
  echoTime: number;
  steps: readonly (readonly ScoreEvent[])[];
}

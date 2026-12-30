import type { DrumId } from './instruments';
import type { Intensity, Score, ScoreEvent, Section, Song, VoiceId } from './types';

export const BAR = 16;

const LETTERS: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const ACCIDENTALS: Record<string, number> = { '#': 1, b: -1, '': 0 };
const QUALITIES: Record<string, readonly number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  dim: [0, 3, 6],
  7: [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
};
/** Chord degrees as a musician counts them: position in the chord and octaves above. */
const DEGREES: Record<string, readonly [tone: number, octave: number]> = {
  1: [0, 0], 3: [1, 0], 5: [2, 0], 7: [3, 0], 8: [0, 1], 10: [1, 1], 12: [2, 1], 15: [0, 2],
};
/** Lowest note where the root of a chord lands for each voice. */
const LOWEST: Record<VoiceId, number> = { lead: 60, answer: 60, comp: 55, arp: 57, bass: 36 };
const LOUDNESS: Record<string, number> = { X: 1, x: 0.75, o: 0.4 };

interface Chord {
  root: number;
  tones: readonly number[];
  passing: boolean;
  /** Sixteenth where it starts, counted from the beginning of the song. */
  start: number;
}

/** Pitch class from 0 to 11, or -1 when it is not a note. */
export function pitchClass(name: string): number {
  const match = /^([a-g])([#b]?)$/.exec(name);
  return match ? (LETTERS[match[1]] + ACCIDENTALS[match[2]] + 12) % 12 : -1;
}

export function midi(name: string): number {
  const match = /^([a-g])([#b]?)(\d)$/.exec(name);
  if (!match) throw new Error(`"${name}" is not a note`);
  return LETTERS[match[1]] + ACCIDENTALS[match[2]] + (Number(match[3]) + 1) * 12;
}

function parseChord(text: string, start: number): Chord {
  const match = /^(~?)([A-G])([#b]?)(.*)$/.exec(text);
  const tones = match && QUALITIES[match[4]];
  if (!match || !tones) throw new Error(`"${text}" is not a chord`);
  return { root: pitchClass(match[2].toLowerCase() + match[3]), tones, passing: match[1] === '~', start };
}

/** Bars of a text, with every `%` already replaced by the bar before it. */
export function barsOf(text: string): string[] {
  const bars: string[] = [];
  for (const bar of text.split('|')) bars.push(bar.trim() === '%' ? bars[bars.length - 1] : bar.trim());
  return bars;
}

/** One token per sixteenth: longer notes are filled with holds and longer silences with silence. */
function toSteps(text: string): string[] {
  return barsOf(text).flatMap((bar) => {
    const tokens = bar.split(/\s+/);
    if (BAR % tokens.length) throw new Error(`a bar cannot be split in ${tokens.length}: "${bar}"`);
    const fill = BAR / tokens.length - 1;
    return tokens.flatMap((token) => [token, ...Array<string>(fill).fill(token === '.' ? '.' : '-')]);
  });
}

const foldFrom = (lowest: number, pitch: number): number => lowest + ((((pitch - lowest) % 12) + 12) % 12);

function notesOf(token: string, chord: Chord, voice: VoiceId): number[] {
  const lowest = LOWEST[voice];
  if (token === 'x') return chord.tones.map((tone) => foldFrom(lowest, chord.root + tone)).sort((a, b) => a - b);
  const degree = DEGREES[token];
  if (!degree) return [midi(token)];
  // A triad has no seventh: the octave takes its place.
  const tone = chord.tones[degree[0]] ?? 12;
  return [foldFrom(lowest, chord.root) + tone + degree[1] * 12];
}

const levelOf = (name: string): Intensity => (name.length - name.replace(/^\++/, '').length) as Intensity;

/** Shorter patterns start over until the section ends. */
function repeatTo<Item>(items: readonly Item[], length: number, what: string): Item[] {
  if (!items.length || length % items.length) throw new Error(`${what} does not fit in its section`);
  return Array.from({ length }, (_, index) => items[index % items.length]);
}

function layChords(song: Song, order: readonly Section[]): { chords: Chord[]; total: number } {
  const chords: Chord[] = [];
  let total = 0;
  for (const section of order) {
    for (const bar of barsOf(section.chords)) {
      const names = bar.split(/\s+/);
      names.forEach((name, index) => chords.push(parseChord(name, total + (index * BAR) / names.length)));
      total += BAR;
    }
  }
  if (!chords.length) throw new Error(`"${song.order}" has no chords`);
  return { chords, total };
}

/** Turns the text of a song into what has to sound on every sixteenth. */
export function compileSong(song: Song): Score {
  const order = song.order.split(/\s+/).map((name) => song.sections[name]);
  const { chords, total } = layChords(song, order);
  const steps: ScoreEvent[][] = Array.from({ length: total }, () => []);
  const chordAt = (step: number): number => chords.findLastIndex((chord) => chord.start <= step);

  const addVoice = (name: string, text: string, start: number, length: number) => {
    const voice = name.replace(/^\++/, '') as VoiceId;
    const instrument = song.instruments[voice];
    if (!instrument) throw new Error(`${voice} has no instrument`);
    const tokens = repeatTo(toSteps(text), length, voice);
    tokens.forEach((token, index) => {
      if (token === '.' || token === '-') return;
      let held = 1;
      while (tokens[index + held] === '-') held += 1;
      const step = start + index;
      const [, passing, ahead, note] = /^(~?)(>?)(.+)$/.exec(token)!;
      const chord = chords[(chordAt(step) + (ahead ? 1 : 0)) % chords.length];
      const event: ScoreEvent = {
        instrument,
        voice,
        notes: notesOf(note, chord, voice),
        length: held,
        velocity: index % 4 ? 0.85 : 1,
        level: levelOf(name),
        passing: Boolean(passing) || chord.passing,
      };
      steps[step].push(event);
      if (voice === 'lead') {
        steps[step].push({ ...event, notes: event.notes.map((pitch) => pitch - 12), velocity: event.velocity * 0.5, level: 2 });
      }
    });
  };

  const addDrums = (text: string, start: number, length: number) => {
    for (const line of text.trim().split('\n')) {
      const [, name, pattern] = /^\s*(\S+)\s+(.+)$/.exec(line)!;
      const drum = name.replace(/^\++/, '') as DrumId;
      repeatTo(barsOf(pattern).flatMap((bar) => [...bar]), length, drum).forEach((hit, index) => {
        const velocity = LOUDNESS[hit];
        if (velocity) steps[start + index].push({ drum, voice: 'drums', notes: [], length: 1, velocity, level: levelOf(name), passing: false });
      });
    }
  };

  let start = 0;
  for (const section of order) {
    const { chords: chordText, drums, ...voices } = section;
    const length = barsOf(chordText).length * BAR;
    for (const [name, text] of Object.entries(voices)) addVoice(name, text, start, length);
    addDrums(drums, start, length);
    start += length;
  }

  const stepTime = 60 / song.bpm / 4;
  return { stepTime, swing: song.swing ?? 0, gain: song.gain, echoTime: song.echo * stepTime, steps };
}

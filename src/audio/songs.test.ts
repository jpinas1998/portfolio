import { describe, expect, it } from 'vitest';
import { BAR, barsOf, compileSong, midi, pitchClass } from './notation';
import { bringSongs, scoreOf as scoreFor, SONG_IDS as ids, songForTheme, songOf } from './songs';
import { defineSong, type SongId } from './types';

await bringSongs();
const scoreOf = (id: SongId) => scoreFor(id)!;

describe('songs', () => {
  it('are at least six, each loop lasts 20 seconds or more and no two are the same', () => {
    expect(ids).toEqual(expect.arrayContaining(['gym', 'solar', 'depot', 'forest', 'havana', 'rooftop']));
    for (const id of ids) {
      const { steps, stepTime } = scoreOf(id);
      expect(steps.length * stepTime, id).toBeGreaterThanOrEqual(20);
    }
    const melodies = ids.map((id) => scoreOf(id).steps.flat().filter((event) => event.voice === 'lead').map((event) => event.notes[0]).join());
    expect(new Set(melodies).size).toBe(ids.length);
  });

  it.each(ids)('%s: every voice lasts as long as its section, and the sections differ', (id) => {
    const { sections, order } = songOf(id)!;
    expect(order.split(' ').every((name) => name in sections)).toBe(true);
    for (const [name, section] of Object.entries(sections)) {
      const { chords, drums, ...voices } = section;
      const bars = barsOf(chords).length;
      expect(barsOf(voices.lead!).length, `${name} lead`).toBe(bars);
      for (const [voice, text] of Object.entries(voices)) expect(bars % barsOf(text).length, `${name} ${voice}`).toBe(0);
      for (const line of drums.trim().split('\n')) {
        for (const bar of barsOf(line.trim().replace(/^\S+\s+/, ''))) expect(bar, `${name}: ${line}`).toHaveLength(BAR);
      }
    }
    expect(new Set(Object.values(sections).map((section) => section.lead)).size).toBe(Object.keys(sections).length);
  });

  it.each(ids)('%s: only notes marked as passing leave the scale, one in ten at most', (id) => {
    const scale = new Set(songOf(id)!.scale.split(' ').map(pitchClass));
    const notes = scoreOf(id).steps.flat().flatMap((event) => event.notes.map((note) => ({ note, passing: event.passing })));
    const outside = notes.filter(({ note }) => !scale.has(note % 12));
    expect(outside.filter(({ passing }) => !passing)).toEqual([]);
    expect(outside.length / notes.length).toBeLessThanOrEqual(0.1);
  });

  it.each(ids)('%s: its layers grow with the intensity', (id) => {
    const events = scoreOf(id).steps.flat();
    const playing = [0, 1, 2].map((level) => events.filter((event) => event.level <= level).length);
    expect(playing[1]).toBeGreaterThan(playing[0]);
    expect(playing[2]).toBeGreaterThan(playing[1]);
  });

  it('keep the 3-2 clave and the guajeo in Havana', () => {
    const { steps } = scoreOf('havana');
    const hits = (match: (event: (typeof steps)[number][number]) => boolean) =>
      steps.flatMap((events, step) => (events.some(match) ? [step % BAR] : []));
    expect(new Set(hits((event) => event.drum === 'clave'))).toEqual(new Set([0, 3, 6, 10, 12]));
    // The piano syncopates the whole 3 side and only lands on the beat when the 2 side starts.
    expect(new Set(hits((event) => event.voice === 'arp'))).toEqual(new Set([1, 3, 5, 7, 8, 10, 11, 13, 15]));
    expect(new Set(hits((event) => event.voice === 'bass'))).toEqual(new Set([3, 6, 11, 14]));
  });

  it('go with the scenery of the same name, or with the box when there is none', () => {
    expect(songForTheme('havana')).toBe('havana');
    expect(songForTheme('moon')).toBe('gym');
    expect(songForTheme('toString')).toBe('gym');
    expect(songForTheme(undefined)).toBe('gym');
  });
});

describe('notation', () => {
  const song = (lead: string, chords = 'Am') =>
    defineSong({ bpm: 120, scale: 'a b c d e f g', gain: 1, echo: 3, instruments: { lead: 'chip', bass: 'bass' }, order: 'A', sections: { A: { chords, lead, drums: 'kick x...x...x...x...' } } });

  it('reads notes, holds, rests, chord degrees and repeated bars', () => {
    expect([midi('a4'), midi('c5'), midi('f#5'), midi('bb4')]).toEqual([69, 72, 78, 70]);
    const { steps } = compileSong(song('a4 - . 8 | %', 'Am | F'));
    const notes = steps.flatMap((events, step) => events.filter((event) => event.voice === 'lead' && event.level === 0).map((event) => [step, event.notes[0], event.length]));
    expect(notes).toEqual([[0, 69, 8], [12, 81, 4], [16, 69, 8], [28, 77, 4]]);
  });

  it('says what is wrong with a text it cannot read', () => {
    expect(() => compileSong(song('a4 c5 e5'))).toThrow('"a4 c5 e5"');
    expect(() => compileSong(song('h4 - - -'))).toThrow('"h4" is not a note');
    expect(() => compileSong(song('a4 - - -', 'H'))).toThrow('"H" is not a chord');
    expect(() => compileSong(song('a4 | a4', 'Am'))).toThrow('lead does not fit');
  });
});

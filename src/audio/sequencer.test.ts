import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeContext } from './fake-context';
import { GameAudio } from './index';
import { DRUMS_STAY, LAYER_OUT, LOOKAHEAD, Sequencer, TUNE_OUT, type Part } from './sequencer';
import { bringSongs, scoreOf as scoreFor } from './songs';
import type { Intensity, Score, ScoreEvent, SongId } from './types';

await bringSongs();
const scoreOf = (id: SongId) => scoreFor(id)!;

interface Written {
  score: Score;
  event: ScoreEvent;
  time: number;
  stepTime: number;
}

interface Fade {
  score: Score;
  what: Part | Intensity;
  to: number;
  at: number;
  seconds: number;
}

function studio() {
  const written: Written[] = [];
  const fades: Fade[] = [];
  const clock = { now: 0 };
  const sequencer = new Sequencer({
    now: () => clock.now,
    openDeck: (score) => ({
      play: (event, time, stepTime) => written.push({ score, event, time, stepTime }),
      fade: (what, to, at, seconds) => fades.push({ score, what, to, at, seconds }),
      layer: (what, to, at, seconds) => fades.push({ score, what, to, at, seconds }),
      close: () => undefined,
    }),
  });
  const run = (seconds: number, tick = 0.05) => {
    for (const end = clock.now + seconds; clock.now < end - 1e-9; ) {
      clock.now += tick;
      sequencer.tick();
    }
  };
  return { written, fades, clock, sequencer, run };
}

describe('sequencer', () => {
  it('writes every note ahead of time and on the grid, however irregular the page is', () => {
    const { written, clock, sequencer, run } = studio();
    const score = scoreOf('gym');
    sequencer.setSong(score);
    sequencer.resume();
    const first = written[0].time;
    for (const tick of [0.05, 0.19, 0.02, 0.13, 0.05, 0.17]) {
      const from = written.length;
      run(tick, tick);
      expect(written.slice(from).every(({ time }) => time >= clock.now)).toBe(true);
    }
    for (const { time } of written) {
      const steps = (time - first) / score.stepTime;
      expect(Math.abs(steps - Math.round(steps))).toBeLessThan(1e-6);
    }
  });

  it('skips what it is late for instead of piling it up', () => {
    const { written, clock, sequencer } = studio();
    sequencer.setSong(scoreOf('gym'));
    sequencer.resume();
    const before = written.length;
    clock.now += 5;
    sequencer.tick();
    const late = written.slice(before);
    expect(late.length).toBeGreaterThan(0);
    expect(late.every(({ time }) => time >= clock.now && time <= clock.now + LOOKAHEAD)).toBe(true);
  });

  it('starts over when the loop ends', () => {
    const { written, sequencer, run } = studio();
    const score = scoreOf('gym');
    sequencer.setSong(score);
    sequencer.resume();
    run(score.steps.length * score.stepTime + 2);
    const kicks = written.filter(({ event }) => event.drum === 'kick');
    expect(kicks[kicks.length - 1].time).toBeGreaterThan(score.steps.length * score.stepTime);
  });

  /** The songs in the order in which the game changes them. */
  const CHANGES: [SongId, SongId][] = [['gym', 'rooftop'], ['rooftop', 'havana'], ['havana', 'depot'], ['depot', 'forest'], ['forest', 'solar']];

  it.each(CHANGES)('goes from %s to %s without stopping the beat, and sliding from one speed to the other (CA-21)', (from, to) => {
    const { written, fades, clock, sequencer, run } = studio();
    const [last, next] = [scoreOf(from), scoreOf(to)];
    sequencer.setIntensity(1);
    sequencer.setSong(last);
    sequencer.resume();
    run(6.3);
    const change = clock.now;
    sequencer.setSong(next);
    run(8);
    const beat = written.filter(({ event }) => event.drum).map(({ time }) => time).sort((a, b) => a - b);
    const bar = Math.max(last.stepTime, next.stepTime) * 16;
    beat.slice(1).forEach((time, index) => expect(time - beat[index]).toBeLessThan(bar));
    const speeds = written.map(({ stepTime }) => stepTime);
    speeds.slice(1).forEach((speed, index) => expect(Math.abs(speed / speeds[index] - 1)).toBeLessThan(0.08));
    expect(speeds.at(-1)).toBeCloseTo(next.stepTime);
    // The tune leaves little by little, and its drums stay until the ones of the next song have joined.
    const leaving = (what: Part) => fades.find((fade) => fade.score === last && fade.what === what && fade.to === 0)!;
    const coming = (what: Part) => fades.find((fade) => fade.score === next && fade.what === what && fade.to === 1)!;
    expect(leaving('tune').seconds).toBe(TUNE_OUT);
    expect(leaving('drums').at - change).toBeGreaterThanOrEqual(DRUMS_STAY);
    expect(coming('drums').at).toBeLessThan(leaving('drums').at);
    expect(coming('tune').at).toBeLessThan(leaving('tune').at + 0.01);
  });

  it('comes in at the same place of the bar', () => {
    const { written, clock, sequencer, run } = studio();
    const [last, next] = [scoreOf('gym'), scoreOf('havana')];
    sequencer.setSong(last);
    sequencer.resume();
    run(5.1);
    sequencer.setSong(next);
    const change = clock.now;
    run(3);
    const place = ({ score, event }: Written) => score.steps.findIndex((events) => events.includes(event)) % 16;
    const together = written.filter(({ score, time }) => score === next && time > change);
    const pairs = together.flatMap((one) => written.filter((other) => other.score === last && Math.abs(other.time - one.time) < 0.004).map((other) => [place(one), place(other)]));
    expect(pairs.length).toBeGreaterThan(3);
    for (const [one, other] of pairs) expect(one).toBe(other);
  });

  it('adds layers when the intensity goes up, and drops them little by little when it goes down', () => {
    const { written, fades, sequencer, run } = studio();
    sequencer.setSong(scoreOf('gym'));
    sequencer.resume();
    const levels = (seconds: number) => {
      // What was already written still belongs to the level before.
      run(0.3);
      const from = written.length;
      run(seconds);
      return new Set(written.slice(from).map(({ event }) => event.level));
    };
    expect(levels(4)).toEqual(new Set([0]));
    sequencer.setIntensity(2);
    expect(levels(4)).toEqual(new Set([0, 1, 2]));
    sequencer.setIntensity(0);
    expect(fades.slice(-2)).toMatchObject([{ what: 1, to: 0, seconds: LAYER_OUT }, { what: 2, to: 0, seconds: LAYER_OUT }]);
    expect(LAYER_OUT).toBeGreaterThan(1);
    expect(levels(LAYER_OUT - 0.6)).toEqual(new Set([0, 1, 2]));
    run(0.6);
    expect(levels(4)).toEqual(new Set([0]));
  });

  it('writes nothing while paused and picks up where it was', () => {
    const { written, clock, sequencer, run } = studio();
    const score = scoreOf('gym');
    sequencer.setSong(score);
    sequencer.resume();
    run(2);
    sequencer.pause();
    const before = written.length;
    const paused = clock.now;
    run(10);
    expect(written).toHaveLength(before);
    sequencer.resume();
    const heard = written.slice(0, before).filter(({ time }) => time <= paused);
    const next = written[before];
    const at = (entry: Written) => score.steps.findIndex((events) => events.includes(entry.event));
    expect(at(next)).toBeGreaterThanOrEqual(at(heard[heard.length - 1]));
    expect(at(next) - at(heard[heard.length - 1])).toBeLessThanOrEqual(2);
  });
});

describe('game audio', () => {
  const settings = { muted: false, music: 0.7, effects: 0.8 };

  beforeEach(() => {
    vi.useFakeTimers();
    FakeContext.opened = [];
    vi.stubGlobal('AudioContext', FakeContext);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const run = (seconds: number) => {
    for (let index = 0; index < seconds * 20; index += 1) {
      for (const context of FakeContext.opened) if (context.state === 'running') context.currentTime += 0.05;
      vi.advanceTimersByTime(50);
    }
  };

  /** What the music channel lets through: from the fader of the songs to the master one. */
  const musicLevel = (context: FakeContext) => {
    // Order of creation in the mixer: output, trim, music, effects, duck, songs.
    const [output, , music, , duck, songs] = context.gains;
    return output.gain.value * music.gain.value * duck.gain.value * songs.gain.value;
  };

  it('opens no sound card until the visitor does something', () => {
    const audio = new GameAudio(settings);
    audio.setSong('gym');
    audio.play('jump');
    audio.configure({ ...settings, music: 0.2 });
    run(1);
    expect(FakeContext.opened).toHaveLength(0);
    expect(audio.debug()).toMatchObject({ created: false, scheduled: 0, song: 'gym' });
    audio.unlock();
    run(1);
    expect(FakeContext.opened).toHaveLength(1);
    expect(audio.debug().scheduled).toBeGreaterThan(0);
  });

  it('lowers the music to less than half behind a panel, and brings it back', () => {
    const audio = new GameAudio(settings);
    audio.unlock();
    audio.setSong('gym');
    run(1);
    const [context] = FakeContext.opened;
    const full = musicLevel(context);
    audio.duck(true);
    run(1);
    expect(musicLevel(context)).toBeLessThanOrEqual(full / 2);
    expect(musicLevel(context)).toBeGreaterThan(0);
    audio.duck(false);
    run(1);
    expect(musicLevel(context)).toBeCloseTo(full);
  });

  it('stops the music when suspended, lets the sound card sleep and still answers to buttons', () => {
    const audio = new GameAudio(settings);
    audio.unlock();
    audio.setSong('gym');
    run(1);
    const [context] = FakeContext.opened;
    audio.suspend();
    const { scheduled } = audio.debug();
    run(3);
    expect(audio.debug()).toMatchObject({ scheduled, state: 'suspended' });
    const { sources } = context;
    audio.play('click');
    expect(context.state).toBe('running');
    expect(context.sources).toBeGreaterThan(sources);
    expect(musicLevel(context)).toBe(0);
    run(3);
    expect(context.state).toBe('suspended');
    audio.resume();
    run(1);
    expect(audio.debug().scheduled).toBeGreaterThan(scheduled);
    expect(musicLevel(context)).toBeGreaterThan(0);
  });

  it('creates no sound at all while muted', () => {
    const audio = new GameAudio({ ...settings, muted: true });
    audio.unlock();
    audio.setSong('gym');
    audio.play('rep');
    audio.configure({ ...settings, muted: true, effects: 0.1 });
    run(2);
    const [context] = FakeContext.opened;
    expect(context.sources).toBe(0);
    expect(context.gains[0].gain.value).toBe(0);
    audio.configure(settings);
    run(1);
    expect(context.gains[0].gain.value).toBe(1);
    expect(audio.debug().scheduled).toBeGreaterThan(0);
    audio.configure({ ...settings, muted: true });
    run(0.05);
    expect(context.gains[0].gain.value).toBe(0);
  });

  it('goes back to sleep after any click or key while there is nothing to hear', () => {
    const audio = new GameAudio(settings);
    audio.unlock();
    const [context] = FakeContext.opened;
    audio.suspend();
    run(3);
    audio.unlock();
    run(3);
    expect(context.state).toBe('suspended');
    audio.resume();
    audio.configure({ ...settings, muted: true });
    run(3);
    audio.unlock();
    expect(context.state).toBe('suspended');
    audio.configure(settings);
    expect(context.state).toBe('running');
  });

  it('plays a short sample when a volume moves, even in the pause menu', () => {
    const audio = new GameAudio(settings);
    audio.unlock();
    audio.suspend();
    run(3);
    const [context] = FakeContext.opened;
    const { sources } = context;
    audio.configure({ ...settings, effects: 0.3 });
    expect(context.sources).toBeGreaterThan(sources);
    const afterEffects = context.sources;
    run(1);
    audio.configure({ ...settings, effects: 0.3, music: 0.3 });
    expect(context.sources).toBeGreaterThan(afterEffects);
  });

  it('works in silence where the browser cannot make sound', () => {
    vi.stubGlobal('AudioContext', undefined);
    const audio = new GameAudio(settings);
    expect(audio.supported).toBe(false);
    expect(() => {
      audio.unlock();
      audio.setSong('gym');
      audio.setIntensity(2);
      audio.duck(true);
      audio.play('jump');
      audio.configure({ ...settings, music: 0 });
      audio.suspend();
      audio.resume();
      audio.dispose();
    }).not.toThrow();
    expect(audio.debug()).toMatchObject({ created: false, state: 'none', scheduled: 0, peak: 0 });
  });
});

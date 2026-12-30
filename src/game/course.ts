import type { Chapter } from '../content/types';
import { buildCircuit, type Stop } from './circuit';
import type { Controls } from './entities/player';
import type { GameEvent } from './events';
import { roundsOf } from './exercises/rounds';
import { BEYOND } from './level/build';
import type { SaveFile } from './save';
import { tally } from './score';
import { World } from './world';

/** Seconds from one stop to the start of the next run, and from one chapter to another. */
export const DASH_TIME = 0.45;
export const TRIP_TIME = 1.8;
/** What is run between two chapters, and where the arch between them stands. */
const TRIP = 560;
const ARCH = 310;

interface CourseOptions {
  levels: readonly Chapter[];
  save: SaveFile;
  emit: (event: GameEvent) => void;
  /** Chapter to begin with. */
  level: number;
  /** Nothing moves on its own: from one stop to the next at once. */
  calm?: boolean;
}

/** The chapter that comes next: it can already be seen on the other side of the arch. */
export interface Coming {
  world: World;
  /** Where the arch is in the world that ends, and what separates the places of both. */
  arch: number;
  shift: number;
}

/** The whole circuit: which stop is next, wherever it is, and when there is none left. */
export class Course {
  readonly stops: readonly Stop[];
  world: World;
  /** Position in `stops` of the one being played. */
  at: number;
  coming: Coming | null = null;
  /** Nothing left to do: the clock is stopped and the result can be seen. */
  over = false;
  private readonly save: SaveFile;
  private readonly emit: CourseOptions['emit'];
  private readonly calm: boolean;
  private next = 0;
  /** How it went against the best time until then, once the circuit ends in one go: `best` if there is a new one. */
  outcome: { gap: number | null; best: boolean } | null = null;

  constructor({ levels, save, emit, level, calm = false }: CourseOptions) {
    this.stops = buildCircuit(levels);
    this.save = save;
    this.emit = emit;
    this.calm = calm;
    this.at = this.pending(this.firstOf(level), level);
    this.world = this.open(this.at);
    this.enter(this.at);
  }

  get stop(): Stop {
    return this.stops[this.at];
  }

  /** The id of the race: with other stops or movements, times cannot be compared. */
  get id(): string {
    return this.stops.map(({ key, exercise }) => `${key}:${exercise}`).join();
  }

  private result(at: number) {
    return this.save.race.stops[this.stops[at].key]?.result ?? null;
  }

  /** The best time so far, if it was made on these same stops. */
  private get best() {
    const { best } = this.save.race;
    return best?.course === this.id ? best : null;
  }

  /** Seconds behind the best time, counting the stops already finished. With nothing to compare with, something skipped or a chapter played apart, there is none. */
  get gap(): number | null {
    return this.over ? (this.outcome?.gap ?? null) : this.behind();
  }

  private behind(): number | null {
    const { stops, whole } = this.save.race;
    if (!whole || this.results.includes('scaled')) return null;
    const laps = this.best?.stops ?? {};
    const both = this.stops.filter(({ key }) => stops[key]?.result && laps[key]);
    return both.length ? both.reduce((sum, { key }) => sum + stops[key].time - laps[key].time, 0) : null;
  }

  get results(): ReturnType<Course['result']>[] {
    return this.stops.map((_, at) => this.result(at));
  }

  private firstOf(level: number): number {
    return Math.max(0, this.stops.findIndex((stop) => stop.level === level));
  }

  /** The next one to do from there on, first in that chapter and then around the circuit. With none, it stays. */
  private pending(from: number, level: number): number {
    const order = this.stops.map((_, index) => (from + index) % this.stops.length).filter((at) => !this.result(at));
    const next = order.find((at) => this.stops[at].level === level) ?? order[0];
    this.over = next === undefined;
    return next ?? from;
  }

  private open(at: number, streak = 0, running = false): World {
    const { level, index, key } = this.stops[at];
    return new World({
      stops: this.stops.filter((stop) => stop.level === level),
      at: index,
      run: this.save.stop(key),
      emit: (event) => this.handle(event),
      streak,
      running,
      known: this.save.data.known,
      calm: this.calm,
      laps: this.calm ? undefined : this.best?.stops,
    });
  }

  private enter(at: number): void {
    this.at = at;
    this.save.race.chapter = this.stop.chapter.id;
  }

  /** Where the character runs to when the text has been read. */
  private plan(): void {
    const { world, calm, stop, next } = this;
    const { level } = this.stops[next];
    const from = world.spot.barrier + BEYOND;
    if (level === stop.level) {
      world.exit = { x: from, time: calm ? 0 : DASH_TIME };
      return;
    }
    world.exit = calm ? { x: from, time: 0 } : { x: from + TRIP, time: TRIP_TIME };
    if (calm) return;
    const coming = this.open(next, 0, true);
    this.coming = { world: coming, arch: from + ARCH, shift: world.exit.x - coming.player.x };
  }

  private move(): void {
    const { at, next, coming, world } = this;
    const { level, index, key } = this.stops[next];
    const chapter = level !== this.stop.level;
    const jump = !coming && (chapter || this.calm || next !== at + 1);
    this.enter(next);
    if (chapter) {
      this.world = coming?.world ?? this.open(next, 0, true);
      this.world.score.streak = world.score.streak;
    } else world.goTo(index, this.save.stop(key), next !== at + 1);
    this.emit({ type: 'move', chapter, jump, x: this.world.player.x, y: 0 });
    this.coming = null;
  }

  private handle(event: GameEvent): void {
    this.emit(event);
    if (event.type === 'left') return this.move();
    if (event.type !== 'stop') return;
    const { chapter, station, level, exercise } = this.stop;
    if (event.result === 'done') for (const { id } of roundsOf(exercise)) this.save.learn(id);
    this.save.markRead(chapter.id, station.id);
    this.next = this.pending(this.at, level);
    if (!this.over) return this.plan();
    this.record();
    this.emit({ type: 'finish', x: event.x, y: event.y });
  }

  /** Only a circuit played in one go counts, with nothing skipped, against others with the same stops. */
  private record(): void {
    const { race } = this.save;
    if (!race.whole || this.results.some((result) => result !== 'done')) return;
    const { time } = tally(this.save.view, this.stops);
    const outcome = { gap: this.behind(), best: !this.best || time < this.best.time };
    this.outcome = outcome;
    if (outcome.best) race.best = { time, course: this.id, stops: structuredClone(race.stops) };
  }

  step(dt: number, controls: Controls): void {
    this.world.step(dt, controls);
  }

  /** Goes to a chapter without undoing anything: to what is left of it or, if it is finished, to what is left elsewhere. */
  visit(level: number): void {
    this.coming = null;
    this.outcome = null;
    this.enter(this.pending(this.firstOf(level), level));
    this.world = this.open(this.at);
  }

  /** Somebody asked for that chapter: if it is finished, it is played again. */
  choose(level: number): void {
    const own = this.stops.filter((stop) => stop.level === level);
    if (own.every(({ key }) => this.save.race.stops[key]?.result)) this.save.forget(own.map(({ key }) => key));
    this.visit(level);
  }

  restart(): void {
    this.save.restart();
    this.visit(0);
  }
}

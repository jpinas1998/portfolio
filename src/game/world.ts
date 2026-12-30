import { seededRandom, type Random } from '../engine/random';
import type { Stop } from './circuit';
import { Departure, type Exit } from './departure';
import { Boss, WAITS } from './entities/boss';
import { createPlayer, MOVE, stepPlayer, type Controls, type Player } from './entities/player';
import { Swarm } from './entities/swarm';
import type { GameEvent } from './events';
import { exerciseOf } from './exercises/registry';
import { hasRounds, repsOf } from './exercises/rounds';
import type { Exercise } from './exercises/types';
import { ghostOf, writeDown, type Ghost, type Lap } from './ghost';
import { buildLevel, type Block, type Level, type Spot } from './level/build';
import { Road } from './road';
import type { Result, StopRun } from './save';
import { REPS } from './score';
import { Scoreboard } from './scoreboard';
import { anyPressed, Training } from './training';

export interface WorldOptions {
  /** The stops of the chapter. */
  stops: readonly Stop[];
  /** The one to begin with, and its saved progress. The world writes on it. */
  at?: number;
  run: StopRun;
  emit: (event: GameEvent) => void;
  streak?: number;
  /** Somebody who was already playing comes in running, with the clock on; otherwise it waits for the first move. */
  running?: boolean;
  /** Nobody shows the movements and no bugs come while training: for the home page. */
  peaceful?: boolean;
  /** Nothing moves on its own. */
  calm?: boolean;
  /** The movements that the player has already done some other time: nobody shows them again. */
  known?: readonly string[];
  /** The best time of each stop, to run against it. */
  laps?: Readonly<Record<string, Lap>>;
}

/** Nobody moves more than this in one step. */
const glide = (from: number, to: number, most = 4.5) => from + Math.max(-most, Math.min(most, to - from));
/** `read`: everything about the project is on screen, for as long as the player wants, and the clock is stopped. `leave`: on the run to what comes next. */
export type WorldPhase = 'run' | 'train' | 'read' | 'leave';

const STEP_LENGTH = 26;
/** Nobody skips a text without seeing it, nor with the last press of a workout. */
const GLANCE = 0.5;
const BITE = 0.4;
export const SKIP_AFTER = 8;

/** One chapter being played: run, train, and on to the next stop. It knows nothing about the screen, the sound or the browser. */
export class World {
  readonly level: Level;
  readonly player: Player;
  readonly score: Scoreboard;
  readonly training = new Training();
  readonly road: Road;
  swarm: Swarm | null = null;
  /** One for each stop that has it, waiting there from the start. */
  readonly bosses: readonly (Boss | null)[];
  /** The best time of this stop, done again next to the player. */
  ghost: Ghost | null = null;
  /** Decided when a stop is finished. Without one, it was the last and the character stays there. */
  exit: Exit | null = null;
  /** Position of the stop being played. */
  at: number;
  /** Seconds since the chapter started, pauses aside: it moves the animations. */
  time = 0;
  /** Where the character was one step ago, to draw it between two steps. */
  previousX = 0;
  previousY = 0;
  private readonly emitter: WorldOptions['emit'];
  private readonly random: Random;
  private readonly peaceful: boolean;
  private readonly known: readonly string[];
  private readonly laps: Readonly<Record<string, Lap>>;
  /** Where the round began, from the spot: what was gained in the others is not lost. */
  private base = 0;
  private awake: boolean;
  private walked = 0;
  /** Seconds since the text was whole. */
  private rested = 0;
  private asked = false;
  private leaving: Departure | null = null;

  constructor({ stops, at = 0, run, emit, streak = 0, running = false, peaceful = false, calm = false, known = [], laps = {} }: WorldOptions) {
    this.level = buildLevel(stops);
    this.at = at;
    this.emitter = emit;
    this.awake = running;
    this.peaceful = peaceful;
    this.known = known;
    this.laps = laps;
    this.random = seededRandom(`${this.level.chapter.id}-play`);
    this.score = new Scoreboard(run, streak);
    this.player = createPlayer(this.spot.from);
    this.road = new Road({ level: this.level, player: this.player, score: this.score, emit });
    this.bosses = this.level.spots.map(({ stop: { exercise } }, index) => (hasRounds(exercise) ? new Boss(repsOf(exercise), calm, index < at || (index === at && run.result !== null)) : null));
    this.settle();
    this.open();
    if (running) this.player.vx = MOVE.run;
  }

  get phase(): WorldPhase {
    return this.exercise ? 'train' : !this.run.result ? 'run' : this.leaving ? 'leave' : 'read';
  }

  get spot(): Spot {
    return this.level.spots[this.at];
  }

  get run(): StopRun {
    return this.score.run;
  }

  get exercise(): Exercise | null {
    return this.training.exercise;
  }

  get boss(): Boss | null {
    return this.bosses[this.at];
  }

  /** Somebody shows the movement, or waits for the player to begin: it starts when they do. */
  get waiting(): boolean {
    return this.training.waiting;
  }

  /** Nobody gets stuck: after a while, any workout can be scaled. */
  get canSkip(): boolean {
    return this.exercise !== null && this.training.here >= SKIP_AFTER && this.training.celebrating <= 0;
  }

  /** Whoever comes to a stop that is already finished stays there, next to its text. */
  private settle(): void {
    const { player, spot } = this;
    Object.assign(player, { x: this.run.result ? spot.x : spot.from, y: 0, vx: 0, vy: 0, facing: 1, stunned: 0, jumping: false });
    player.ground = this.level.blocks[0];
    this.previousX = player.x;
    this.previousY = 0;
  }

  /** What was written of an attempt left halfway is of no use, but its time still counts. */
  private open(): void {
    const { run, spot } = this;
    this.base = 0;
    if (!run.result) Object.assign(run, { path: [], marks: [] });
    this.ghost = this.peaceful || run.result ? null : ghostOf(this.laps[spot.stop.key], spot.stop.exercise);
  }

  /** The next stop along the way starts where the character is; any other, wherever it is. */
  goTo(at: number, run: StopRun, jump: boolean): void {
    this.at = at;
    this.score.run = run;
    this.leaving = null;
    this.exit = null;
    if (jump) this.settle();
    this.open();
    this.player.vx = MOVE.run;
  }

  step(dt: number, controls: Controls): void {
    this.time += dt;
    this.previousX = this.player.x;
    this.previousY = this.player.y;
    this.awake ||= anyPressed(controls) || controls.direction !== 0;
    this.score.tick(dt, this.awake && !this.waiting);
    if (this.awake) this.road.step(dt, this.at);
    this.moveSwarm(dt);
    this.boss?.step(dt, this.exercise ? this.player.x - this.spot.x + (this.training.round?.reach ?? WAITS) : WAITS);
    const { phase } = this;
    if (phase === 'train') this.train(dt, controls);
    else if (phase === 'run') {
      this.walk(dt, controls);
      writeDown(this.run, this.player.x - this.spot.from, this.player.y);
    } else if (phase === 'leave') this.leave(dt);
    else this.rest(dt, controls);
  }

  private get place(): { x: number; y: number } {
    return { x: this.player.x, y: this.player.y };
  }

  private get footing(): Block | undefined {
    return this.level.blocks.find((block) => block === this.player.ground);
  }

  private walk(dt: number, controls: Controls): void {
    const { player, spot } = this;
    for (const type of stepPlayer(player, controls, this.level.blocks, dt)) {
      this.emitter({ type, ...this.place, surface: this.footing?.look });
      if (type === 'bump' && player.bumped === this.level.crate) this.road.openCrate(this.time);
    }
    player.x = Math.max(spot.from, Math.min(player.x, spot.x));
    this.markSteps(dt);
    this.road.meet();
    if (player.x >= spot.x && player.ground) this.start(controls);
  }

  private markSteps(dt: number): void {
    const { player, footing } = this;
    if (!footing) return;
    this.walked += Math.abs(player.vx) * dt;
    if (this.walked < STEP_LENGTH) return;
    this.walked = 0;
    this.emitter({ type: 'step', ...this.place, surface: footing.look });
  }

  private start(controls: Controls): void {
    Object.assign(this.player, { x: this.spot.x, y: 0, vx: 0, vy: 0, facing: 1 });
    const { exercise } = this.spot.stop;
    this.run.path.push(Math.round(this.spot.x - this.spot.from), 0);
    this.training.start(exercise, this.random, controls, (id) => (this.peaceful ? 'alone' : this.known.includes(id) ? 'knows' : 'learns'));
    this.swarm = this.peaceful ? null : new Swarm(this.training.total, this.random);
    this.emitter({ type: 'exercise-start', ...this.place });
  }

  private moveSwarm(dt: number): void {
    const { swarm, player, spot, training } = this;
    if (this.waiting) return;
    const open = training.exercise && training.celebrating <= 0 && player.stunned <= 0;
    if (!swarm?.step(dt, open ? player.x - spot.x : Infinity)) return;
    player.stunned = BITE;
    this.score.streak = 0;
    this.emitter({ type: 'hurt', ...this.place });
  }

  private train(dt: number, controls: Controls): void {
    const { player, spot, training } = this;
    player.stunned = Math.max(0, player.stunned - dt);
    // Bitten: nothing is lost but the moment.
    if (player.stunned > 0) {
      training.here += dt;
      return;
    }
    const { round } = training;
    const outcome = training.step(dt, controls);
    if (outcome === 'round') {
      this.base = player.x - spot.x;
      this.emitter({ type: 'round', ...this.place });
      return;
    }
    const { shown } = training;
    if (round?.path && shown) {
      const [x, y] = round.path(shown.progress, shown.motion);
      // From the end of a demonstration to the beginning again, without a cut.
      Object.assign(player, { x: glide(player.x, spot.x + this.base + x), y: glide(player.y, y) });
    }
    if (round && (outcome === 'effort' || outcome === 'rep')) {
      this.emitter({ type: outcome, stance: round.stance, done: training.finishing, ...this.place });
    }
    if (outcome === 'rep') this.count();
    if (outcome === 'miss') {
      this.score.noRep(player.x, player.y - 40);
      this.emitter({ type: 'no-rep', ...this.place });
    }
    if (outcome === 'done') this.finish('done');
  }

  /** A repetition: for the score, for the best time, for the first of the bugs and for the boss. */
  private count(): void {
    const { player, spot, training, run, boss } = this;
    this.score.add(REPS.rep, player.x + 34, player.y - 44);
    run.marks.push(Math.round(run.time * 100) / 100);
    const foe = this.swarm?.swat();
    if (foe) this.emitter({ type: 'swat', x: spot.x + foe.x, y: -8 });
    if (boss) this.emitter({ type: boss.strike() ? 'collapse' : 'blow', x: spot.x + boss.x, y: -70 });
    // Shown while it celebrates: the bar is loaded before going on.
    if (training.finishing) this.score.load(this.prizes, player.x, player.y - 44);
  }

  private get prizes() {
    const { stack } = this.spot.stop.station;
    return stack?.length ? stack : (['medal'] as const);
  }

  private finish(result: Result): void {
    this.run.result = result;
    this.rested = 0;
    this.asked = false;
    this.leaving = null;
    this.swarm?.scatter();
    this.emitter({ type: 'stop', result, ...this.place });
  }

  /** As in a CrossFit class: the way opens and the score says so. */
  skip(): void {
    if (!this.canSkip) return;
    this.training.stop();
    this.boss?.fall();
    this.finish('scaled');
  }

  /** Somebody has read enough. */
  goOn(): void {
    this.asked = this.phase === 'read';
  }

  private rest(dt: number, controls: Controls): void {
    this.rested += dt;
    if (exerciseOf(this.spot.stop.exercise).aloft) this.player.y = Math.min(0, this.player.y + 120 * dt);
    if (!this.asked && (this.rested < GLANCE || !controls.wasPressed('right'))) return;
    this.asked = false;
    // After the last one there is nowhere to run: only the result is left to see.
    if (!this.exit) return this.emitter({ type: 'result', ...this.place });
    this.leaving = new Departure(this.player, this.exit);
    this.player.facing = 1;
    this.emitter({ type: 'leave', ...this.place });
  }

  private leave(dt: number): void {
    if (!this.exit || !this.leaving?.step(dt, this.player)) return;
    this.exit = null;
    this.emitter({ type: 'left', ...this.place });
  }
}

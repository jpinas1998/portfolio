import { Camera } from '../engine/camera';
import { Input } from '../engine/input';
import { Particles } from '../engine/particles';
import type { Lang } from '../i18n/text';
import { Athlete } from './exercises/athlete';
import type { ExerciseId } from './exercises/registry';
import { browserStorage, SaveFile } from './save';
import { ACHIEVEMENT_IDS } from './score';
import { SHOWN, trainingWorld } from './showcase';
import { Stage } from './stage';
import type { World } from './world';

const ROUTINE: readonly ExerciseId[] = ['snatch', 'double-unders', 'squat', 'burpees'];
/** Seconds of rest between workouts. */
const REST = 0.9;

export interface AttractOptions {
  lang: Lang;
  calm: boolean;
  /** Where the character stands, from 0 (left) to 1 (right). */
  focus(): number;
}

/** The home scene: the game itself, with the character training alone in the first chapter. */
export class Attract {
  private readonly stage: Stage;
  private readonly options: AttractOptions;
  /** The look the visitor chose last time. */
  private readonly skin = new SaveFile(browserStorage(), ACHIEVEMENT_IDS).data.skin;
  private readonly input = new Input();
  private readonly camera: Camera;
  private readonly particles: Particles;
  private world: World;
  private athlete = new Athlete();
  private round = 0;
  private rest = REST;

  constructor(canvas: HTMLCanvasElement, options: AttractOptions) {
    this.options = options;
    this.camera = new Camera(options.calm);
    this.particles = new Particles(options.calm);
    this.world = this.build();
    this.stage = new Stage(canvas, options.calm, {
      step: (dt) => this.step(dt),
      draw: (alpha) => this.draw(alpha),
      resized: () => this.aim(),
    });
    this.aim();
  }

  private build(): World {
    return trainingWorld(ROUTINE[this.round % ROUTINE.length], ({ type, x, y }) => {
      if (type === 'rep') this.particles.burst({ x, y, count: 12, colors: ['#ffffff', '#dfe8e4'], spread: Math.PI, gravity: 90 });
    });
  }

  private aim(): void {
    const { viewWidth } = this.stage.renderer.viewport;
    this.camera.x = this.world.spot.x - viewWidth * this.options.focus();
    this.camera.previousX = this.camera.x;
  }

  private step(dt: number): void {
    const { world, input } = this;
    const { exercise, training } = world;
    // It walks nowhere: it stands on the spot and starts when it has rested.
    if (exercise && training.id) input.hold(training.celebrating > 0 ? [] : this.athlete.actions(training.id, exercise, dt));
    else {
      this.rest -= dt;
      input.hold([]);
    }
    if (exercise || (this.rest <= 0 && !world.run.result)) world.step(dt, input);
    else world.time += dt;
    input.endStep();
    world.score.popups.length = 0;
    this.particles.update(dt);
    if (!world.run.result) return;
    this.round += 1;
    this.rest = REST;
    this.athlete = new Athlete();
    this.world = this.build();
  }

  private draw(alpha: number): void {
    const { world, camera, particles, skin } = this;
    this.stage.renderer.draw({ world, camera, particles, skin, lang: this.options.lang, skills: SHOWN, quiet: true }, alpha);
  }

  /** With reduced motion there is a single still frame. */
  start(): void {
    if (this.options.calm) this.stage.redraw();
    else this.stage.start();
  }

  stop(): void {
    this.stage.stop();
  }

  dispose(): void {
    this.stage.dispose();
  }
}

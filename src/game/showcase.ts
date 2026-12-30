import { levels } from '../content';
import { Input } from '../engine/input';
import { STEP } from '../engine/loop';
import { buildCircuit } from './circuit';
import { Athlete } from './exercises/athlete';
import type { ExerciseId } from './exercises/registry';
import { emptyRun } from './save';
import { World } from './world';

/** On the bar when nobody is playing: at home and in the picture of the site. */
export const SHOWN = ['python', 'postgresql', 'lambda', 'docker'] as const;

/** The first chapter with a single movement, and the character already in place. */
export function trainingWorld(exercise: ExerciseId, emit: ConstructorParameters<typeof World>[0]['emit'] = () => undefined): World {
  const world = new World({ stops: [{ ...buildCircuit(levels)[0], exercise }], run: emptyRun(), emit, peaceful: true });
  Object.assign(world.player, { x: world.spot.x });
  world.previousX = world.player.x;
  return world;
}

/** The bar overhead, for a picture. */
export function liftingWorld(): World {
  const world = trainingWorld('snatch');
  const input = new Input();
  const athlete = new Athlete();
  world.step(STEP, input);
  while (world.exercise && (!world.exercise.done || world.exercise.motion < 0.93)) {
    input.hold(athlete.actions('snatch', world.exercise, STEP));
    world.step(STEP, input);
    input.endStep();
  }
  world.score.popups.length = 0;
  return world;
}

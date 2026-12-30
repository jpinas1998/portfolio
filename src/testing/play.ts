import { levels, quickLevels } from '../content';
import { Input } from '../engine/input';
import { STEP } from '../engine/loop';
import { Course } from '../game/course';
import type { GameEvent } from '../game/events';
import { SaveFile } from '../game/save';
import { ACHIEVEMENT_IDS } from '../game/score';
import type { World } from '../game/world';
import { runner } from './bot';

interface PlayOptions {
  clumsy?: boolean;
  calm?: boolean;
  quick?: boolean;
  /** To go on with what was saved. */
  save?: SaveFile;
  /** Called after each step. */
  watch?: (world: World, course: Course) => void;
}

/** Plays a whole course, from the first stop to do to the end. */
export function play({ clumsy, calm, quick = false, save = new SaveFile(null, ACHIEVEMENT_IDS, quick), watch }: PlayOptions = {}) {
  const events: GameEvent[] = [];
  const course = new Course({ levels: quick ? quickLevels : levels, save, level: 0, calm, emit: (event) => events.push(event) });
  if (course.over) course.restart();
  const input = new Input();
  const decide = runner({ clumsy });
  let time = 0;
  /** The most that the character moves on screen in one step. */
  let leap = 0;
  while (!course.over && time < 300) {
    const { world, coming } = course;
    const { x } = world.player;
    input.hold(decide(world, STEP));
    course.step(STEP, input);
    input.endStep();
    time += STEP;
    leap = Math.max(leap, Math.abs(course.world.player.x - x + (course.world !== world && coming ? coming.shift : 0)));
    watch?.(course.world, course);
  }
  return { save, events, course, time, leap };
}

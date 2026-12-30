import type { Action } from '../engine/input';
import { Athlete } from '../game/exercises/athlete';
import type { Exercise } from '../game/exercises/types';
import type { World } from '../game/world';
import { say } from '../i18n/text';

/** Words a person reads in a second, and what it takes to start moving after that. */
export const READING = 4;
const REACTION = 0.3;

/** One wrong move, where there is such a thing: `null` when nothing can go wrong. */
function slip({ cue }: Exercise, key: Action, age: number): Action[] | null {
  if (cue.kind === 'track') return cue.position < cue.from - 0.1 && age % 0.2 < 0.1 ? [key] : [];
  if (cue.kind === 'fill') return cue.level < cue.from / 3 ? [key] : [];
  if (cue.kind === 'choose') return age % 0.2 < 0.1 ? [cue.answer ? 'left' : 'right'] : [];
  if (cue.kind === 'balance') return [cue.value < 0 ? 'left' : 'right'];
  if (cue.kind !== 'moves') return null;
  const wrong = (['left', 'right', 'jump'] as const).find((move) => move !== cue.moves[cue.entered]);
  return wrong && age % 0.2 < 0.1 ? [wrong] : [];
}

/**
 * Goes from stop to stop: jumps over whatever is in the way and does the workouts.
 * The clumsy one reads what to do first, takes a moment to react and gets each round wrong once.
 */
export function runner({ clumsy = false } = {}): (world: World, dt: number) => Action[] {
  let athlete = new Athlete();
  let place = '';
  let seen = 0;
  let blocked = 0;
  let failed = 0;
  return (world, dt) => {
    const { player, level, exercise, training, spot, phase } = world;
    const now = `${spot.stop.key}/${training.at}`;
    if (place !== now) {
      place = now;
      failed = world.run.noReps;
      seen = 0;
      athlete = new Athlete();
    }
    seen += dt;
    if (exercise && training.round) {
      const { id, hint, keys } = training.round;
      if (clumsy) {
        const words = Math.max(...(['en', 'es'] as const).map((lang) => say(hint, lang).split(' ').length));
        if (seen < words / READING + REACTION || training.here < REACTION) return [];
        if (!training.waiting) {
          const wrong = world.run.noReps > failed ? null : slip(exercise, keys[0], training.age);
          if (wrong) return wrong;
        }
      }
      // Any key ends the demonstration.
      if (training.waiting) return training.here > 0.1 ? [keys[0]] : [];
      return athlete.actions(id, exercise, dt);
    }
    // It does not read: it goes on as soon as it can.
    if (phase === 'read') return world.time % 0.2 < 0.1 ? ['right'] : [];
    if (phase === 'leave') return [];
    const ahead = (x: number, reach: number) => x > player.x && x < player.x + reach;
    const wall = level.blocks.some(({ look, x }) => look !== 'floor' && look !== 'crate' && ahead(x, 26));
    const enemy = level.enemies.some(({ kind, alive, x }) => alive && kind !== 'legacy' && ahead(x, 44));
    blocked = Math.abs(player.vx) < 5 && player.ground ? blocked + dt : 0;
    const start = Boolean(player.ground) && (wall || enemy || blocked > 0.3);
    return start || (!player.ground && player.vy < 0) ? ['right', 'jump'] : ['right'];
  };
}

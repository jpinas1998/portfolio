import type { BlockTones } from '../art/blocks';
import { DOOR_HEIGHT, drawDoor } from '../art/items';
import { DEFAULT_PROP, drawProp, propFrames } from '../art/props';
import type { SkillId } from '../content/skills';
import { exerciseOf } from '../game/exercises/registry';
import { endOf, repsOf } from '../game/exercises/rounds';
import type { Spot } from '../game/level/build';
import type { World } from '../game/world';
import type { Brush } from './brush';
import { bringsProp, drawGear } from './gear';

export interface Scenery {
  brush: Brush;
  world: World;
  skills: readonly SkillId[];
  tones: BlockTones;
  calm: boolean;
  /** Only the place to train and who trains there. */
  quiet: boolean;
}

/** Rubber on both sides and wood in the middle, level with the floor. */
function drawPlatform(brush: Brush, x: number, room: number): void {
  brush.rect(x - 34, 0, 68 + room, 5, '#752');
  brush.rect(x - 34, 0, 68 + room, 4, '#333');
  brush.rect(x - 20, 0, 40 + room, 4, '#c85');
  brush.rect(x - 20, 0, 40 + room, 1, '#ec8');
}

function drawProject({ brush, world, calm }: Scenery, { stop, propX }: Spot, index: number): void {
  const prop = stop.station.prop ?? DEFAULT_PROP;
  const frame = calm ? 0 : Math.floor(world.time * 1.4 + index) % propFrames(prop);
  brush.shadow(propX, 28);
  brush.draw(`prop/${prop}/${frame}`, () => drawProp(prop, frame), propX, 0);
}

/** Every stop on screen: its platform, its project and the equipment that nobody is using. */
export function drawStops(scenery: Scenery): void {
  const { brush, world, skills, quiet, calm } = scenery;
  world.level.spots.forEach((spot, index) => {
    const { exercise } = spot.stop;
    const { room = 0 } = exerciseOf(exercise);
    if (!brush.sees(spot.x - 110, spot.barrier - spot.x + 150)) return;
    drawPlatform(brush, spot.x, room);
    if (!quiet && !bringsProp(spot)) drawProject(scenery, spot, index);
    if (index === world.at && world.exercise) return;
    const finished = index < world.at || (index === world.at && world.run.result !== null);
    const done = finished ? repsOf(exercise) : 0;
    const dx = finished ? endOf(exercise) : 0;
    const gear = { brush, spot, x: spot.x + dx, y: 0, figure: null, moment: 0, done, time: world.time, skills, boss: world.bosses[index], round: 0, here: 0, calm };
    drawGear(gear, 'behind');
    drawGear(gear, 'front');
  });
}

/** Closes the way after each stop, and rolls up with its last repetition. */
export function drawBarriers({ brush, world, tones }: Scenery): void {
  world.level.spots.forEach(({ barrier }, index) => {
    if (!brush.sees(barrier - 4, 24)) return;
    const { celebrating, finishing } = world.training;
    const here = index === world.at;
    const raised = index < world.at || (here && world.run.result) ? 1 : here && finishing ? 1 - celebrating * 2 : 0;
    brush.draw(`open/${tones.metal}`, () => drawDoor(true, tones), barrier, 0);
    if (raised < 1) brush.draw(`closed/${tones.metal}`, () => drawDoor(false, tones), barrier, -raised * raised * DOOR_HEIGHT);
  });
}

import { drawBug, drawCurledBug, drawGhost, drawGiantBug, drawLegacy, drawSpring, drawSquashedBug, drawWings } from '../art/foes';
import { INK } from '../art/grid';
import { drawCrate } from '../art/items';
import { isHidden, type Bug, type Enemy } from '../game/entities/enemies';
import type { Foe } from '../game/entities/swarm';
import type { Brush } from './brush';
import type { Scenery } from './stops';

/** Squashed bugs stay on the floor for a moment. */
const squashedAt = new WeakMap<Enemy, number>();

/** The springs and the mystery crate. */
export function drawBlocks({ brush, world, calm }: Scenery): void {
  const { springs, crate } = world.level;
  for (const { x, age } of springs) {
    const down = age < 0.12;
    brush.shadow(x, 14);
    brush.draw(`spring/${down}`, () => drawSpring(down), x, 0);
  }
  if (!crate) return;
  const open = world.road.crateHit !== null;
  const float = calm ? 0 : Math.round(Math.sin(world.time * 2.2) * 1.2);
  brush.draw(`crate/${open}`, () => drawCrate(open), crate.x, crate.y + (open ? 0 : float));
}

/** Each one in its own way: on its feet, rolling, with wings, head over heels from the sky or huge. */
function drawBugAt(brush: Brush, { gait, x, y, age, facing }: Bug): void {
  const frame = Math.floor(age * 9) % 4;
  const left = facing < 0;
  // The higher it is, the smaller its shadow.
  brush.shadow(x, gait === 'chase' ? 18 : Math.max(2, Math.round(8 + y / 25)));
  if (gait === 'chase') brush.draw(`giant/${frame % 2}`, () => drawGiantBug(frame), x, y);
  else if (gait === 'roll') brush.draw(`curled/${frame}`, () => drawCurledBug(frame), x, y);
  else if (gait === 'drop' && y < 0) brush.draw(`bug/${frame}/over`, () => drawBug(frame).flipped(-7), x, y);
  else {
    if (gait === 'fly') brush.draw(`wings/${frame % 2}`, () => drawWings(frame), x + (left ? 2 : -2), y - 8);
    brush.draw(`bug/${frame}/${left}`, () => (left ? drawBug(frame).mirrored() : drawBug(frame)), x, y);
  }
}

function drawLegacyBlock({ brush, calm }: Scenery, { x, y, state, timer }: Extract<Enemy, { kind: 'legacy' }>): void {
  const warning = state === 'warning';
  const danger = warning || state === 'falling';
  const mood = warning ? 'alert' : state === 'waiting' || state === 'rising' ? 'asleep' : 'falling';
  brush.rect(x - 13, 0, 26, 2, danger ? '#c33a' : '#0003');
  if (warning || mood === 'asleep') {
    for (let link = y - 30; link > -brush.groundY - 4; link -= 5) brush.rect(x - 1 + (Math.round(link / 5) % 2), link, 2, 4, '#898');
  }
  brush.draw(mood, () => drawLegacy(mood), x + (warning && !calm ? Math.round(Math.sin(timer * 70)) : 0), y);
  if (danger) brush.text('!', x + 19, y - 14, { size: brush.letters(14, 18, 48), color: '#fa0', outline: INK });
}

export function drawEnemies(scenery: Scenery): void {
  const { brush, world } = scenery;
  for (const enemy of world.level.enemies) {
    const { x, y } = enemy;
    if (isHidden(enemy) || !brush.sees(x - 24, 48)) continue;
    if (enemy.kind === 'legacy') drawLegacyBlock(scenery, enemy);
    else if (enemy.kind === 'flaky') {
      const { solid, age } = enemy;
      const frame = Math.floor(age * 4) % 2;
      if (enemy.alive) brush.draw(`ghost/${solid}/${frame}`, () => drawGhost(solid, frame), x, y);
    } else if (enemy.alive) drawBugAt(brush, enemy);
    else {
      const since = squashedAt.get(enemy) ?? world.time;
      squashedAt.set(enemy, since);
      const left = 0.7 - (world.time - since);
      if (left > 0) brush.draw('splat', drawSquashedBug, x, 0, enemy.gait === 'chase' ? 2 : 1, Math.min(1, left * 3));
    }
  }
}

const FLIGHT = 0.75;

/** The bugs that come while somebody trains: on their feet or, after a repetition, head over heels. */
export function drawSwarm({ brush, world }: Scenery): void {
  const { swarm, spot } = world;
  swarm?.foes.forEach(({ kind, x, age, gone }: Foe) => {
    const at = spot.x + x;
    if (!brush.sees(at - 40, 80)) return;
    const frame = Math.floor(age * 9) % (kind === 'bug' ? 4 : 2);
    const paint = () => (kind === 'bug' ? drawBug(frame) : drawGhost(true, frame));
    if (gone === null) {
      brush.shadow(at, 8);
      brush.draw(`${kind}/${frame}`, paint, at, 0);
      return;
    }
    if (gone > FLIGHT) return;
    brush.draw(`${kind}/${frame}/over`, () => paint().flipped(-7), at - gone * 150, -8 - gone * 210 + gone * gone * 330, 1, Math.min(1, (FLIGHT - gone) * 4));
  });
}

/** Between two chapters: the year and the place that come next, as on the arch of a race. */
export function drawArch(brush: Brush, x: number, year: string, name: string): void {
  const half = 58;
  const top = -128;
  for (const post of [-half, half - 10]) {
    brush.rect(x + post - 1, top, 12, -top, INK);
    brush.rect(x + post, top, 10, -top, '#fa0');
    brush.rect(x + post, top, 3, -top, '#fd7');
    for (let y = -12; y > top; y -= 24) brush.rect(x + post, y, 10, 8, '#223');
  }
  brush.rect(x - half - 5, top - 1, half * 2 + 10, 44, INK);
  brush.rect(x - half - 4, top, half * 2 + 8, 42, '#1c2b27');
  brush.rect(x - half - 4, top, half * 2 + 8, 3, '#fa0');
  brush.rect(x - half - 4, top + 39, half * 2 + 8, 3, '#fa0');
  brush.text(year, x, top + 15, { size: Math.round(brush.scale * 19), color: '#fd7' });
  brush.text(name, x, top + 31, { size: brush.letters(11, 16, 40), color: '#fff' });
}

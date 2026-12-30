import { drawLegacy, drawMonolith, drawService } from '../art/foes';
import { SequenceExercise } from '../game/exercises/sequence';
import type { Boss } from '../game/entities/boss';
import type { Brush } from './brush';
import { drawTeam, drawWorm, lifted, type Gear } from './gear';

const INK = '#122';
/** How big it is next to the other one. */
const BIG = 2;
const CRACKS = 4;
const SERVICES = 7;
/** Seconds that the team takes to get there, and from where it comes. */
const ARRIVAL = 0.7;
const AWAY = 190;

/** A light for each repetition that is left, all along its chest. */
function lights(brush: Brush, x: number, { left, total, sinceBlow }: Boss): void {
  const gap = 84 / total;
  for (let index = 0; index < total; index += 1) {
    const at = x - 42 + gap * index + gap / 2;
    const on = index < left;
    const fresh = index === left && sinceBlow < 0.35;
    brush.rect(at - 5, -58, 10, 10, INK);
    brush.rect(at - 4, -57, 8, 8, fresh ? '#fff' : on ? '#3b7' : '#533');
    if (on) brush.rect(at - 3, -56, 3, 2, '#bec');
  }
}

/** Everything that was inside, finally free. */
function parts(brush: Brush, x: number, { sinceBlow }: Boss, time: number, calm: boolean): void {
  const out = calm ? 1 : Math.min(1, sinceBlow / 0.6);
  for (let index = 0; index < SERVICES; index += 1) {
    const at = x + (index - (SERVICES - 1) / 2) * 22 * out;
    const frame = calm ? 0 : Math.floor(time * 6 + index) % 2;
    const hop = calm ? 0 : Math.abs(Math.sin(time * 5 + index)) * 9 + (1 - out * out) * 70;
    brush.shadow(at, 6);
    brush.draw(`service/${index}/${frame}`, () => drawService(index, frame), at, -hop);
  }
}

/** Something heavy falls on each place that the character has just left, and the ground shakes when it jumps. */
function attack({ brush, x, exercise }: Gear, boss: number): void {
  if (!(exercise instanceof SequenceExercise)) return;
  const { stride, side, motion } = exercise;
  if (stride > 0) {
    const under = x - (exercise.aside ?? 0) - side * 22;
    brush.rect(under - 13, 0, 26, 2, '#c33a');
    brush.draw('falling', () => drawLegacy('falling'), under, -150 * stride * stride);
  }
  if (motion > 0) {
    const wave = boss - 40 - motion * 150;
    for (const [dx, h] of [[0, 5], [6, 9], [12, 6]]) brush.rect(wave + dx, -h, 5, h, '#fd8');
  }
}

/** The boss, whole or in pieces, and what goes on in the round. */
function drawBehind(gear: Gear, boss: Boss): void {
  const { brush, spot, x, figure, time, round, calm } = gear;
  const at = spot.x + boss.place;
  if (!boss.left) {
    parts(brush, at, boss, time, calm);
    return drawTeam({ ...gear, time: calm ? 0 : time }, x, 'victory');
  }
  const hurt = boss.sinceBlow < 0.25;
  // It breathes, and it trembles when it is hit.
  const shake = hurt && !calm ? Math.round(Math.sin(boss.sinceBlow * 90) * 2) : 0;
  const cracks = Math.floor((1 - boss.left / boss.total) * CRACKS);
  brush.shadow(at, 54);
  brush.draw(`boss/${cracks}/${hurt}`, () => drawMonolith(cracks, hurt), at + shake, !calm && Math.sin(time * 2.6) > 0.5 ? 1 : 0, BIG);
  lights(brush, at + shake, boss);
  if (round === 0) attack(gear, at);
  if (round === 3 && figure) drawTeam(gear, x - away(gear), away(gear) > 0 ? 'run' : 'worm');
}

/** How far the team still is. */
const away = ({ calm, here }: Gear): number => (calm ? 0 : (1 - Math.min(1, here / ARRIVAL)) * AWAY);

/** The team drives the worm into it with every repetition. */
const ram = (moment: number): number => Math.sin(Math.max(0, (moment - 0.7) / 0.3) * Math.PI) * 14;

function drawFront(gear: Gear, boss: Boss): void {
  const { brush, x, figure, moment, round } = gear;
  if (!boss.left) return drawWorm({ brush, figure: null }, x);
  if (!figure) return;
  if (round === 2) lifted.front?.(gear);
  if (round === 3) drawWorm(gear, x - away(gear) + ram(moment));
}

export function drawBossGear(gear: Gear, boss: Boss, side: 'behind' | 'front'): void {
  if (side === 'behind') drawBehind(gear, boss);
  else drawFront(gear, boss);
}

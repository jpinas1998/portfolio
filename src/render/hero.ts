import { frameAt, loopFrame, type AnimationId } from '../art/poses';
import { drawFigure, type Figure } from '../art/rig';
import type { SkinId } from '../art/skins';
import type { SkillId } from '../content/skills';
import { exerciseOf, type Stance } from '../game/exercises/registry';
import type { World } from '../game/world';
import type { Brush } from './brush';
import { drawGear } from './gear';

/** Pixels walked in a whole turn of the legs: feet do not slide. */
const STRIDE = 62;
const LANDING = 0.09;
const GUIDE = -34;
/** The ones whose movement never stops, and the ones that end up holding something. */
const LOOPS: readonly Stance[] = ['push', 'carry', 'bike', 'jack', 'handstand', 'climb'];
const HOLDS: readonly Stance[] = ['snatch', 'jerk', 'climb'];

/** Pixels behind whoever trains. */
const GHOST = 17;
const shadeOf = (skin: SkinId, animation: AnimationId, frame: number) => {
  const { grid } = drawFigure(skin, animation, frame);
  grid.tint('#49c5f0', '#e9fbff');
  return grid;
};

/** The character and the guide. There is one per world: it remembers the last steps, not the game. */
export class HeroPainter {
  private readonly brush: Brush;
  private readonly calm: boolean;
  private readonly figures = new Map<string, Figure>();
  private stride = 0;
  private lastTime = 0;
  private landedAt = 0;
  private airborne = false;

  constructor(brush: Brush, calm: boolean) {
    this.brush = brush;
    this.calm = calm;
  }

  private drawFrame(skin: SkinId, animation: AnimationId, frame: number, x: number, y: number, left = false, alpha = 1): void {
    const paint = () => {
      const { grid } = drawFigure(skin, animation, frame);
      return left ? grid.mirrored() : grid;
    };
    this.brush.draw(`${skin}/${animation}/${frame}/${left}/`, paint, x, y, 1, alpha);
  }

  private walking({ player, time, phase }: World): [AnimationId, number] {
    this.stride += Math.abs(player.vx) * Math.max(0, time - this.lastTime);
    this.lastTime = time;
    if (phase === 'leave') return ['run', frameAt('run', this.stride / STRIDE)];
    if (phase === 'read') return ['victory', this.calm ? 0 : loopFrame('victory', time)];
    if (player.ground && this.airborne) this.landedAt = time;
    this.airborne = !player.ground;
    if (player.stunned > 0) return ['hurt', 0];
    if (this.airborne) return [player.vy < 40 ? 'jump' : 'fall', 0];
    if (Math.abs(player.vx) > 14) return ['run', frameAt('run', this.stride / STRIDE)];
    // Each world has its own clock: what happened in the last one is ahead of this one.
    const since = time - this.landedAt;
    if (since >= 0 && since < LANDING) return ['land', 0];
    return ['idle', this.calm ? 0 : loopFrame('idle', time)];
  }

  draw(world: World, skin: SkinId, skills: readonly SkillId[], alpha: number): void {
    const { player, previousX, previousY, level } = world;
    // From one stop to the next there is nothing in between.
    const along = Math.abs(player.x - previousX) > 20 ? 1 : alpha;
    const x = previousX + (player.x - previousX) * along;
    const y = previousY + (player.y - previousY) * along;
    const floor = Math.min(...level.blocks.map((block) => (x > block.x && x < block.x + block.w && block.y >= y - 1 ? block.y : Infinity)));
    this.brush.shadow(x, Math.max(3, 8 - (floor - y) / 14), floor);
    if (world.exercise) this.drawTraining(world, skin, skills, x, y);
    else {
      const [animation, frame] = this.walking(world);
      this.drawFrame(skin, animation, frame, x, y, player.facing < 0, player.safe > 0 && player.stunned <= 0 ? 0.65 : 1);
    }
  }

  private drawTraining({ training, spot, time, player, boss }: World, skin: SkinId, skills: readonly SkillId[], x: number, y: number): void {
    const { shown: exercise, round, at, here } = training;
    if (!exercise || !round) return;
    x += exercise.aside ?? 0;
    const { stance } = round;
    const { motion, done } = exercise;
    const bitten = player.stunned > 0;
    // Whoever has the bar up, or is up in the air, stays there for a moment; the other workouts end with a party.
    const over = training.celebrating > 0 && (LOOPS.includes(stance) || !motion);
    const party = bitten || (over && !HOLDS.includes(stance));
    const moment = over ? 0.999 : Math.min(0.999, motion);
    const animation = bitten ? 'hurt' : party ? 'victory' : stance;
    const frame = bitten ? 0 : party ? loopFrame('victory', time) : frameAt(stance, moment);
    const key = `${skin}/${animation}/${frame}`;
    const figure = this.figures.get(key) ?? drawFigure(skin, animation, frame);
    this.figures.set(key, figure);
    const gear = { brush: this.brush, spot, x, y, figure: party ? null : figure, moment: party ? 0 : moment, done, time, exercise, skills, boss, round: at, here, calm: this.calm };
    drawGear(gear, 'behind');
    this.drawFrame(skin, animation, frame, x, y);
    drawGear(gear, 'front');
  }

  /** The best time, in a single light colour: behind, a step to the left and never in the way. */
  drawGhost({ ghost, run, spot }: World, skin: SkinId): void {
    if (!ghost) return;
    const { x, y, stance, motion, moving, alpha } = ghost.at(run.time);
    const animation = stance ?? (y < -2 ? 'jump' : moving ? 'run' : 'idle');
    const frame = stance ? frameAt(stance, motion) : animation === 'run' ? frameAt('run', x / STRIDE) : 0;
    this.brush.draw(`${skin}/${animation}/${frame}/ghost`, () => shadeOf(skin, animation, frame), spot.from + x - (stance ? GHOST : 0), y, 1, alpha * 0.7);
  }

  /** Whoever works there cheers at every stop, except where they train too. */
  drawGuide({ level, spot, player, training, run, time }: World): void {
    const { guide } = level.chapter;
    if (!guide || (training.round?.stance ?? exerciseOf(spot.stop.exercise).stance) === 'worm') return;
    const x = spot.x + GUIDE;
    const animation = training.finishing || run.result ? 'victory' : training.exercise ? 'talk' : 'idle';
    this.brush.shadow(x, 8);
    this.drawFrame(guide, animation, this.calm ? 0 : loopFrame(animation, time + 1.3), x, 0, player.x < x);
  }
}

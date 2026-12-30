import { describe, expect, it } from 'vitest';
import type { Grid } from './grid';
import { ANIMATION_IDS, ANIMATIONS, frameAt, loopFrame, type AnimationId } from './poses';
import { drawFigure } from './rig';
import { isSkinId, SKIN_IDS, SKINS } from './skins';

const STATES = ['idle', 'run', 'jump', 'fall', 'hurt', 'victory'] as const satisfies readonly AnimationId[];
const WORKOUTS = ['rope', 'squat', 'push', 'worm', 'throw', 'boxjump', 'burpee', 'snatch', 'clean', 'deadlift', 'jerk', 'carry', 'bike', 'climb', 'jack', 'rings', 'handstand', 'sort', 'type', 'copy'] as const satisfies readonly AnimationId[];

const painted = ({ data }: Grid) => data.reduce((sum, pixel) => sum + (pixel ? 1 : 0), 0);
const picture = ({ data }: Grid) => data.join();
const frames = (animation: AnimationId) => Array.from({ length: ANIMATIONS[animation].frames }, (_, frame) => frame);

/** Painted pixels ahead of the feet minus those behind, at the height of the head. */
function lean({ data, width, originX, originY }: Grid): number {
  let sum = 0;
  for (let y = originY - 34; y < originY - 22; y += 1) {
    for (let x = 0; x < width; x += 1) if (data[y * width + x]) sum += Math.sign(x - originX);
  }
  return sum;
}

describe('the character (CA-1)', () => {
  it.each([...STATES, ...WORKOUTS])('has a drawing of its own for %s', (animation) => {
    const others = [...STATES, ...WORKOUTS].filter((other) => other !== animation).flatMap((other) => frames(other).map((frame) => picture(drawFigure('joaquin', other, frame).grid)));
    const own = frames(animation).map((frame) => picture(drawFigure('joaquin', animation, frame).grid));
    expect(own.some((frame) => !others.includes(frame))).toBe(true);
  });

  it.each(['idle', 'run', 'victory', 'talk', ...WORKOUTS] as const)('moves during %s', (animation) => {
    expect(new Set(frames(animation).map((frame) => picture(drawFigure('joaquin', animation, frame).grid))).size).toBeGreaterThan(1);
  });

  it('faces the way it walks: the mirror leans to the other side and keeps every pixel', () => {
    const { grid } = drawFigure('joaquin', 'run', 0);
    const mirror = grid.mirrored();
    expect(lean(grid)).toBeGreaterThan(0);
    expect(lean(mirror)).toBeLessThan(0);
    expect(painted(mirror)).toBe(painted(grid));
    expect(picture(mirror.mirrored())).toBe(picture(grid));
  });

  it('never asks for a frame that is not there', () => {
    for (const animation of ANIMATION_IDS) {
      const { frames: count } = ANIMATIONS[animation];
      for (const moment of [0, 0.4999, 0.999, 1, 7.3]) {
        for (const frame of [frameAt(animation, moment), loopFrame(animation, moment)]) {
          expect(Number.isInteger(frame) && frame >= 0 && frame < count, `${animation} ${moment} → ${frame}`).toBe(true);
        }
      }
    }
  });
});

describe('every skin (CA-2)', () => {
  it.each(SKIN_IDS)('%s works with every animation, inside its canvas', (skin) => {
    for (const animation of ANIMATION_IDS) {
      for (const frame of frames(animation)) {
        const { grid } = drawFigure(skin, animation, frame);
        const { data, width, height } = grid;
        const where = `${animation} ${frame}`;
        expect(painted(grid), where).toBeGreaterThan(200);
        let border = 0;
        for (let x = 0; x < width; x += 1) border += data[x] + data[(height - 1) * width + x];
        for (let y = 0; y < height; y += 1) border += data[y * width] + data[y * width + width - 1];
        expect(border, `${where} is cut at the edge`).toBe(0);
      }
    }
  });

  it('looks different from the others', () => {
    expect(new Set(SKIN_IDS.map((skin) => picture(drawFigure(skin, 'idle', 0).grid))).size).toBe(SKIN_IDS.length);
  });

  it('can be chosen by its id when it is playable, and nothing else can', () => {
    for (const skin of SKIN_IDS) expect(isSkinId(skin), skin).toBe(SKINS[skin].playable);
    for (const other of ['nobody', 'toString', '', null, 3]) expect(isSkinId(other)).toBe(false);
  });
});

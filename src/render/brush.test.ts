import { describe, expect, it } from 'vitest';
import { computeViewport } from '../engine/viewport';
import { Brush } from './brush';

const context = {} as CanvasRenderingContext2D;

describe('the letters drawn in the scene', () => {
  it.each([
    [320, 256, 1],
    [390, 480, 3],
    [844, 390, 3],
    [1440, 900, 2],
    [2560, 1300, 1],
  ])('never go under 14 px at %i×%i with %i pixels per point', (width, height, ratio) => {
    const viewport = computeViewport(width, height, ratio);
    const brush = new Brush(context, viewport);
    brush.resize(viewport, 0, ratio);
    // The sizes of the signs over stations and workouts, and of the words that jump out.
    expect(brush.letters(6, 15, 20) / ratio).toBeGreaterThanOrEqual(14);
    expect(brush.letters(8, 17, 26) / ratio).toBeGreaterThanOrEqual(14);
  });
});

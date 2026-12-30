import type { Random } from '../../engine/random';
import type { BlockTones } from '../blocks';
import type { Grid } from '../grid';

/** Something in a layer that moves on its own. Its first frame is the one shown when motion is reduced. */
export interface Actor {
  x: number;
  y: number;
  frames: number;
  /** Frames per second. */
  pace: number;
  /** Size of the drawing and where its (0, 0) falls. */
  size: readonly [width: number, height: number, originX: number, originY: number];
  paint(g: Grid, frame: number): void;
}

/** A strip that repeats sideways. It is painted once, with y = 0 at the floor and up being negative. */
export interface Layer {
  /** 0 stays still, 1 moves with the floor. */
  depth: number;
  width: number;
  height: number;
  /** Pixels per second on its own, for clouds. */
  drift?: number;
  paint(g: Grid, random: Random): void;
  actors?: readonly Actor[];
}

export interface Theme {
  /** From the top of the screen to the horizon. */
  sky: readonly string[];
  layers: readonly Layer[];
  /** Floor strip, with y = 0 at the surface and going down: bands from the top, the tallest first, and then the details. */
  ground: readonly (readonly [height: number, color: string])[];
  floor(g: Grid, random: Random): void;
  /** Dark shapes along the bottom of the screen, closer than the floor. */
  front(g: Grid, random: Random): void;
  blocks: BlockTones;
}

export const layer = (depth: number, width: number, height: number, paint: Layer['paint'], more: Pick<Layer, 'drift' | 'actors'> = {}): Layer => ({ depth, width, height, paint, ...more });

export const FLOOR = { width: 256, height: 200 } as const;
export const FRONT = { width: 320, height: 26 } as const;

const TURN = Math.PI * 2;

/** Rolling outline that joins with itself at the edges of the strip. */
export function ridge(g: Grid, base: number, swell: number, seed: number, color: string, rough = 0): void {
  for (let x = 0; x < g.width; x += 1) {
    const at = (x / g.width) * TURN;
    const wave = Math.sin(at * 2 + seed) * 0.5 + Math.sin(at * 3 + seed * 2.3) * 0.3 + Math.sin(at * 7 + seed * 5) * 0.2;
    const teeth = rough ? Math.abs(((x * 5 + seed * 40) % 24) - 12) * rough : 0;
    const top = Math.round(base - wave * swell - teeth);
    g.rect(x, top, 1, -top, color);
  }
}

type Puff = readonly [x: number, y: number, radius: number];

/** Round tops over a base: `light` down to the belly and `shade` below. It joins with itself at the edges. */
function heap(g: Grid, puffs: readonly Puff[], y: number, low: (x: number) => number, belly: (x: number, top: number) => number, light: string, shade: string): void {
  for (let x = 0; x < g.width; x += 1) {
    const top = Math.round(Math.min(y, ...puffs.map(([middle, center, radius]) => {
      const away = Math.abs(x - middle);
      const side = Math.min(away, g.width - away) / radius;
      return side < 1 ? center - Math.sqrt(1 - side * side) * radius : y;
    })));
    g.rect(x, top, 1, Math.round(low(x)) - top, shade);
    g.rect(x, top, 1, Math.round(belly(x, top)) - top, light);
  }
}

export function cloud(g: Grid, x: number, y: number, size: number, light: string, shade: string): void {
  const base = y + size * 0.5;
  const puffs = [[-1.7, 0.1, 0.62], [-0.75, -0.35, 0.95], [0.4, -0.65, 1.15], [1.45, -0.05, 0.8], [2.1, 0.25, 0.45]] as const;
  heap(g, puffs.map(([dx, dy, r]) => [x + dx * size, y + dy * size, r * size]), base, () => base, (at) => base - size * (0.42 - Math.sin(((at - x) / size) * 2.2) * 0.16), light, shade);
}

/** A bank of clouds across the whole strip, frayed at the bottom. */
export function bank(g: Grid, y: number, thick: number, seed: number, light: string, shade: string): void {
  const count = Math.round(g.width / (thick * 0.95));
  const puffs = Array.from({ length: count }, (_, index) => index).flatMap((index): Puff[] => {
    const noise = Math.abs(Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453) % 1;
    const [x, r] = [((index + noise * 0.5) * g.width) / count, thick * (0.4 + noise * 0.4)];
    return [[x, y - r * 0.25, r], [x - r * 0.9, y - r * 0.1, r * 0.55], [x + r * 0.95, y - r * 0.3, r * 0.6]];
  });
  const low = (x: number) => y + (Math.sin((x / g.width) * TURN * 5 + seed) + Math.sin((x / g.width) * TURN * 9 + seed * 3)) * thick * 0.1;
  heap(g, puffs, y, low, (x, top) => top + (low(x) - top) * 0.45, light, shade);
  for (let x = 0; x < g.width; x += 1) g.dither(x, low(x), 1, Math.round(thick * 0.2), shade);
}

export function pine(g: Grid, x: number, height: number, color: string, light?: string): void {
  const layers = Math.max(3, Math.round(height / 14));
  g.rect(x - 1, -height * 0.16, 3, Math.ceil(height * 0.16), color);
  for (let row = 0; row < layers; row += 1) {
    const top = -height + (row * height * 0.84) / layers;
    const tall = (height * 1.25) / layers;
    const half = 3 + ((row + 1) / layers) * height * 0.2;
    g.poly([[x, top], [x + half, top + tall], [x - half, top + tall]], color);
    if (light) g.poly([[x, top], [x + half, top + tall], [x + half * 0.35, top + tall]], light);
  }
}

/** Sign of the box where the character trains. */
export const BOX = 'kkk.kkk.k.k/k.k.k.k.k.k/kk..k.k..k./k.k.k.k.k.k/kkk.kkk.k.k';

/** Repeats a drawing along the strip at a regular distance. */
export function every(g: Grid, step: number, draw: (x: number, index: number) => void, from = 0): void {
  for (let x = from, index = 0; x < g.width; x += step, index += 1) draw(x, index);
}

export const pick = <T>(random: Random, list: readonly T[]): T => list[Math.floor(random() * list.length)];

/** Tufts, pebbles or cracks scattered over the floor. */
export function scatter(g: Grid, random: Random, count: number, top: number, bottom: number, colors: readonly string[], size = 2): void {
  for (let index = 0; index < count; index += 1) {
    const wide = 1 + Math.floor(random() * size);
    g.rect(random() * (g.width - wide), top + random() * (bottom - top), wide, 1, pick(random, colors));
  }
}

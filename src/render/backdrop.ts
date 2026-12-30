import { Grid } from '../art/grid';
import { FLOOR, FRONT, type Layer, type Theme } from '../art/themes/kit';
import { seededRandom } from '../engine/random';
import { toSprite, type Brush, type Sprite } from './brush';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Flat bands of colour, blended with an ordered pattern only where they meet. */
function paintSky(colors: readonly string[], width: number, height: number): Grid {
  const g = new Grid(width, height);
  const last = colors.length - 1;
  for (let y = 0; y < height; y += 1) {
    const at = (y / Math.max(1, height - 1)) * last;
    const band = Math.min(last - 1, Math.floor(at));
    const blend = Math.max(0, Math.min(1, (at - band - 0.5) * 2.6 + 0.5)) * 16;
    for (let x = 0; x < width; x += 1) g.dot(x, y, colors[blend > BAYER[(y % 4) * 4 + (x % 4)] + 0.5 ? band + 1 : band]);
  }
  return g;
}

/** Everything behind and under the action. Its pieces are painted when the chapter loads. */
export class Backdrop {
  readonly theme: Theme;
  private readonly layers: readonly { layer: Layer; sprite: Sprite; actors: readonly Sprite[][] }[];
  private readonly floor: Sprite;
  private readonly front: Sprite;
  private sky: Sprite | null = null;

  constructor(theme: Theme, seed: string) {
    this.theme = theme;
    const random = seededRandom(seed);
    const painted = (size: readonly [number, number, number?, number?], paint: (g: Grid) => void): Sprite => {
      const g = new Grid(...size);
      paint(g);
      return toSprite(g);
    };
    this.layers = theme.layers.map((layer) => ({
      layer,
      sprite: painted([layer.width, layer.height, 0, layer.height], (g) => layer.paint(g, random)),
      actors: (layer.actors ?? []).map((actor) => Array.from({ length: actor.frames }, (_, frame) => painted(actor.size, (g) => actor.paint(g, frame)))),
    }));
    this.floor = painted([FLOOR.width, FLOOR.height], (g) => {
      for (const [height, color] of theme.ground) g.rect(0, 0, FLOOR.width, height, color);
      theme.floor(g, random);
    });
    this.front = painted([FRONT.width, FRONT.height * 2, 0, FRONT.height], (g) => theme.front(g, random));
  }

  /** Repeats a strip across the screen, `slide` art pixels to the left. */
  private strip({ context, viewport, scale }: Brush, { image }: Sprite, slide: number, top: number, each?: (left: number) => void): void {
    const width = image.width * scale;
    const offset = Math.round(slide * scale) % width;
    for (let left = offset >= 0 ? -offset : -offset - width; left < viewport.width; left += width) {
      context.drawImage(image, left, top, width, image.height * scale);
      each?.(left);
    }
  }

  drawFar(brush: Brush, cameraX: number, time: number, calm: boolean): void {
    const { context, viewport, groundY, scale } = brush;
    const wide = Math.ceil(viewport.viewWidth);
    if (this.sky?.image.width !== wide || this.sky.image.height !== groundY) this.sky = toSprite(paintSky(this.theme.sky, wide, groundY));
    context.drawImage(this.sky.image, 0, 0, wide * scale, groundY * scale);

    for (const { layer, sprite, actors } of this.layers) {
      const slide = cameraX * layer.depth + (calm ? 0 : (layer.drift ?? 0) * time);
      this.strip(brush, sprite, slide, brush.screenY(-layer.height), (left) =>
        layer.actors?.forEach(({ x, y, pace }, index) => {
          const frames = actors[index];
          const { image, originX, originY } = frames[calm ? 0 : Math.floor(time * pace) % frames.length];
          context.drawImage(image, left + (x - originX) * scale, brush.screenY(y - originY), image.width * scale, image.height * scale);
        }),
      );
    }
  }

  drawFloor(brush: Brush): void {
    this.strip(brush, this.floor, -brush.screenX(0) / brush.scale, brush.screenY(0));
  }

  drawFront(brush: Brush, cameraX: number): void {
    this.strip(brush, this.front, cameraX * 1.3, Math.round(brush.viewport.height - FRONT.height * brush.scale * 1.35));
  }
}

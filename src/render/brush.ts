import type { Grid } from '../art/grid';
import type { Camera } from '../engine/camera';
import type { Viewport } from '../engine/viewport';

/** A drawing ready for the canvas, with the point it hangs from. */
export interface Sprite {
  image: HTMLCanvasElement;
  originX: number;
  originY: number;
}

export function toSprite(grid: Grid): Sprite {
  const image = document.createElement('canvas');
  image.width = grid.width;
  image.height = grid.height;
  const pixels = new ImageData(new Uint8ClampedArray(grid.data.buffer), grid.width, grid.height);
  image.getContext('2d')?.putImageData(pixels, 0, 0);
  return { image, originX: grid.originX, originY: grid.originY };
}

/** `Numbers` only has digits: the ones of the pixel typeface are easy to mix up. */
export const FONT = 'Numbers, "Pixelify Sans Variable", monospace';

interface TextStyle {
  size: number;
  color: string;
  outline?: string;
  alpha?: number;
}

/**
 * The canvas seen in world units. Art grows by a whole number and lands on whole screen pixels:
 * it stays sharp, and still scrolls one screen pixel at a time.
 */
export class Brush {
  readonly context: CanvasRenderingContext2D;
  viewport: Viewport;
  groundY = 0;
  private left = 0;
  private top = 0;
  private ratio = 1;
  private readonly sprites = new Map<string, Sprite>();

  constructor(context: CanvasRenderingContext2D, viewport: Viewport) {
    this.context = context;
    this.viewport = viewport;
  }

  resize(viewport: Viewport, groundY: number, ratio: number): void {
    this.viewport = viewport;
    this.groundY = groundY;
    this.ratio = ratio;
    this.context.imageSmoothingEnabled = false;
  }

  /** Fixes the camera for this frame. */
  look(cameraX: number, camera: Camera): void {
    const { scale } = this.viewport;
    this.left = Math.round(cameraX * scale) - Math.round(camera.shakeX * scale);
    this.top = Math.round(this.groundY * scale) + Math.round(camera.shakeY * scale);
  }

  get scale(): number {
    return this.viewport.scale;
  }

  screenX(x: number): number {
    return Math.round(x * this.scale) - this.left;
  }

  screenY(y: number): number {
    return Math.round(y * this.scale) + this.top;
  }

  /** Is any of it on screen? */
  sees(x: number, w: number): boolean {
    const at = this.screenX(x);
    return at < this.viewport.width && at + w * this.scale > 0;
  }

  /** A drawing is painted once and kept under its `key`: a frame only copies. */
  draw(key: string, paint: () => Grid, x: number, y: number, zoom = 1, alpha = 1): void {
    const { context, sprites } = this;
    let sprite = sprites.get(key);
    if (!sprite) sprites.set(key, (sprite = toSprite(paint())));
    const { image, originX, originY } = sprite;
    const size = Math.max(1, Math.round(this.scale * zoom));
    context.globalAlpha = alpha;
    context.drawImage(image, this.screenX(x) - originX * size, this.screenY(y) - originY * size, image.width * size, image.height * size);
    context.globalAlpha = 1;
  }

  /** Another place has other colours. */
  forget(): void {
    this.sprites.clear();
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    this.context.fillStyle = color;
    const { scale } = this.viewport;
    this.context.fillRect(this.screenX(x), this.screenY(y), Math.round(w * scale), Math.round(h * scale));
  }

  /** On the floor, or on whatever is under it. */
  shadow(x: number, half: number, y = 0): void {
    this.rect(x - half, y, half * 2, 2, '#0003');
  }

  /** Letter size in screen pixels: it follows the art, within what is comfortable to read. */
  letters(art: number, least = 14, most = 22): number {
    return Math.round(Math.max(least * this.ratio, Math.min(most * this.ratio, art * this.scale)));
  }

  private font(size: number): void {
    this.context.font = `400 ${size}px ${FONT}`;
  }

  /** How wide a text is, in art pixels. */
  measure(content: string, size: number): number {
    this.font(size);
    return this.context.measureText(content).width / this.scale;
  }

  /** The closest place to `x` where something `w` wide is whole on screen. */
  inside(x: number, w: number): number {
    const { scale, viewport } = this;
    const from = this.left / scale + 4;
    return Math.max(from, Math.min(x, from + viewport.viewWidth - 8 - w));
  }

  text(content: string, x: number, y: number, { size, color, outline, alpha = 1 }: TextStyle): void {
    const { context } = this;
    this.font(size);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.globalAlpha = alpha;
    // The "fi" of the pixel typeface reads as an "A": something invisible in between keeps the letters apart.
    content = content.replace(/f(?=[fijl])/g, 'f\u200c');
    const [left, top] = [this.screenX(x), this.screenY(y)];
    if (outline) {
      context.strokeStyle = outline;
      context.lineWidth = Math.max(3, size * 0.24);
      context.lineJoin = 'round';
      context.strokeText(content, left, top);
    }
    context.fillStyle = color;
    context.fillText(content, left, top);
    context.globalAlpha = 1;
  }
}

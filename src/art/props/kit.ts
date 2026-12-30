import type { Grid } from '../grid';
import * as C from './palette';

export interface Prop {
  /** Drawings of its little animation. One if it stays still. */
  frames?: number;
  paint(g: Grid, frame: number): void;
}

export function frame(g: Grid, x: number, y: number, w: number, h: number, border: string, fill: string): void {
  g.rect(x, y, w, h, border);
  g.rect(x + 1, y + 1, w - 2, h - 2, fill);
}

export function screen(g: Grid, x: number, y: number, w: number, h: number): void {
  frame(g, x, y, w, h, C.steelDark, C.night);
}

/** Written lines, too small to read. */
export function lines(g: Grid, x: number, y: number, w: number, count: number, color: string): void {
  for (let row = 0; row < count; row += 1) g.rect(x, y + row * 3, row === count - 1 ? Math.round(w * 0.6) : w, 1, color);
}

export function envelope(g: Grid, x: number, y: number, flap: string): void {
  g.rect(x, y, 11, 7, C.white);
  g.line(x, y, x + 5, y + 4, flap);
  g.line(x + 10, y, x + 5, y + 4, flap);
}

/** A sheet on a coloured card. */
export function card(g: Grid, x: number, y: number, color: string): void {
  frame(g, x, y, 14, 10, C.steelDark, color);
  g.rects(C.white, [x + 2, y + 2, 6, 1], [x + 2, y + 5, 9, 1]);
}

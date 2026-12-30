/** Height the scene aims for, in art pixels. The character is 34 tall. */
const TARGET_HEIGHT = 216;
/** Narrower than this and jumps would land off screen. */
const MIN_WIDTH = 216;
/** Taller than this and the character would be lost in the sky. */
const MAX_HEIGHT = 340;

export interface Viewport {
  /** Screen pixels per art pixel: always whole, so pixels stay sharp. */
  scale: number;
  /** Canvas size in screen pixels. */
  width: number;
  height: number;
  /** Scene size in art pixels. */
  viewWidth: number;
  viewHeight: number;
  /** CSS pixels per art pixel. */
  cssScale: number;
}

const widestScale = (width: number): number => Math.max(1, Math.floor(width / MIN_WIDTH));

/** CSS height from which a scene of this width has nothing to gain. */
export const tallestScene = (cssWidth: number, ratio: number): number => (MAX_HEIGHT * widestScale(cssWidth * ratio)) / ratio;

export function computeViewport(cssWidth: number, cssHeight: number, ratio: number): Viewport {
  const width = Math.max(1, Math.round(cssWidth * ratio));
  const height = Math.max(1, Math.round(cssHeight * ratio));
  const scale = Math.max(1, Math.min(Math.round(height / TARGET_HEIGHT), widestScale(width)));
  return { scale, width, height, viewWidth: width / scale, viewHeight: height / scale, cssScale: scale / ratio };
}

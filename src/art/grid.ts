export type Point = readonly [x: number, y: number];

/** Contour of everything that can be touched. */
export const INK = '#122';

const cache = new Map<string, number>();

/** `#rgb`, `#rgba` or their long forms as the canvas stores them in memory (ABGR). */
function pack(color: string): number {
  let value = cache.get(color);
  if (value === undefined) {
    const hex = color.length > 5 ? color.slice(1) : color.slice(1).replace(/./g, '$&$&');
    const bytes = `${hex}ff`.match(/../g) ?? [];
    value = parseInt(bytes.slice(0, 4).reverse().join(''), 16);
    cache.set(color, value);
  }
  return value;
}

/** A small pixel drawing in memory. Without a canvas or smoothing: what is painted here is what is seen. */
export class Grid {
  readonly width: number;
  readonly height: number;
  readonly data: Uint32Array<ArrayBuffer>;
  /** Where (0, 0) falls inside the drawing. */
  readonly originX: number;
  readonly originY: number;

  constructor(width: number, height: number, originX = 0, originY = 0) {
    this.width = width;
    this.height = height;
    this.originX = originX;
    this.originY = originY;
    this.data = new Uint32Array(width * height);
  }

  private put(x: number, y: number, value: number): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const at = y * this.width + x;
    const alpha = value >>> 24;
    if (alpha === 255 || this.data[at] === 0) {
      this.data[at] = value;
      return;
    }
    const under = this.data[at];
    const mix = (shift: number) => {
      const a = (value >>> shift) & 255;
      const b = (under >>> shift) & 255;
      return (b + ((a - b) * alpha) / 255) << shift;
    };
    this.data[at] = (((under >>> 24) << 24) | mix(16) | mix(8) | mix(0)) >>> 0;
  }

  dot(x: number, y: number, color: string): void {
    this.put(Math.round(x) + this.originX, Math.round(y) + this.originY, pack(color));
  }

  /** With `light`, its top edge shines `rim` pixels. */
  rect(x: number, y: number, w: number, h: number, color: string, light?: string, rim = 1): void {
    const value = pack(color);
    const left = Math.round(x) + this.originX;
    const top = Math.round(y) + this.originY;
    for (let row = 0; row < h; row += 1) {
      for (let column = 0; column < w; column += 1) this.put(left + column, top + row, value);
    }
    if (light) this.rect(x, y, w, rim, light);
  }

  /** A box lit from the top left. */
  bevel(x: number, y: number, w: number, h: number, [main, light, dark]: readonly [string, string, string], rim = 2): void {
    this.rect(x, y, w, h, main);
    this.rects(light, [x, y, w, rim], [x, y, rim, h]);
    this.rects(dark, [x, y + h - rim, w, rim], [x + w - rim, y, rim, h]);
  }

  /** Several rectangles of one colour: `[x, y, w, h]`. */
  rects(color: string, ...list: readonly (readonly [number, number, number, number])[]): void {
    for (const [x, y, w, h] of list) this.rect(x, y, w, h, color);
  }

  ellipse(x: number, y: number, rx: number, ry: number, color: string): void {
    for (let row = Math.ceil(-ry); row <= ry; row += 1) {
      const half = Math.floor((rx + 0.5) * Math.sqrt(1 - (row * row) / ((ry + 0.5) * (ry + 0.5))));
      this.rect(x - half, y + row, half * 2 + 1, 1, color);
    }
  }

  disc(x: number, y: number, radius: number, color: string): void {
    this.ellipse(x, y, radius, radius, color);
  }

  /** Keeps the same thickness at any angle, which is what makes limbs look solid. */
  line(x0: number, y0: number, x1: number, y1: number, color: string, thickness = 1): void {
    const steps = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    const steep = Math.abs(y1 - y0) >= Math.abs(x1 - x0);
    const half = (thickness - 1) / 2;
    for (let step = 0; step <= steps; step += 1) {
      const x = x0 + ((x1 - x0) * step) / steps;
      const y = y0 + ((y1 - y0) * step) / steps;
      if (steep) this.rect(x - half, y, thickness, 1, color);
      else this.rect(x, y - half, 1, thickness, color);
    }
  }

  poly(points: readonly Point[], color: string): void {
    const rows = points.map(([, y]) => y);
    for (let y = Math.round(Math.min(...rows)); y < Math.round(Math.max(...rows)); y += 1) {
      const middle = y + 0.5;
      const hits: number[] = [];
      points.forEach(([ax, ay], index) => {
        const [bx, by] = points[(index + 1) % points.length];
        if (ay <= middle !== by <= middle) hits.push(ax + ((middle - ay) * (bx - ax)) / (by - ay));
      });
      hits.sort((a, b) => a - b);
      for (let index = 0; index + 1 < hits.length; index += 2) {
        const left = Math.round(hits[index]);
        this.rect(left, y, Math.max(1, Math.round(hits[index + 1]) - left), 1, color);
      }
    }
  }

  /** Text art: one letter per pixel, or per `wide`×`tall` block, coloured by `palette`. Letters missing from it stay clear. */
  stamp(x: number, y: number, rows: string, palette: Readonly<Record<string, string | undefined>>, wide = 1, tall = 1): void {
    rows.split('/').forEach((row, line) => {
      [...row].forEach((letter, column) => {
        const color = palette[letter];
        if (color) this.rect(x + column * wide, y + line * tall, wide, tall, color);
      });
    });
  }

  /** Checkerboard, to blend two colours the way old consoles did. */
  dither(x: number, y: number, w: number, h: number, color: string): void {
    for (let row = 0; row < h; row += 1) {
      for (let column = (Math.round(x) + Math.round(y) + row) & 1; column < w; column += 2) this.dot(x + column, y + row, color);
    }
  }

  /** Contour around whatever is painted. It is how things that can be touched stand out from the scenery. */
  outline(color = INK): this {
    const { width, data } = this;
    const before = data.slice();
    before.forEach((value, at) => {
      const x = at % width;
      if (!value && (before[at - width] || before[at + width] || (x && before[at - 1]) || (x < width - 1 && before[at + 1]))) data[at] = pack(color);
    });
    return this;
  }

  /** Everything in one colour, as a shadow of itself, and its outline in another. */
  tint(color: string, outline = color): void {
    const ink = pack(INK);
    this.data.forEach((value, at) => {
      if (value) this.data[at] = pack(value === ink ? outline : color);
    });
  }

  /** Upside down, standing on what was at the height `y`. */
  flipped(y: number): Grid {
    const { width, height } = this;
    const copy = new Grid(width, height, this.originX, height - 1 - this.originY - y);
    this.data.forEach((value, at) => {
      copy.data[(height - 1 - Math.floor(at / width)) * width + (at % width)] = value;
    });
    return copy;
  }

  mirrored(): Grid {
    const { width } = this;
    const copy = new Grid(width, this.height, width - 1 - this.originX, this.originY);
    this.data.forEach((value, at) => {
      copy.data[at + width - 1 - 2 * (at % width)] = value;
    });
    return copy;
  }
}

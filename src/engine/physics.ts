/** World units are art pixels: x grows to the right, y grows down and the floor is at 0. */
export interface Solid {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Body {
  /** Centre. */
  x: number;
  /** Feet. */
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  ground: Solid | null;
  /** What its head hit in the last step. */
  bumped: Solid | null;
}

const overlapsX = (body: Body, solid: Solid): boolean =>
  body.x + body.w / 2 > solid.x && body.x - body.w / 2 < solid.x + solid.w;

const overlapsY = (body: Body, solid: Solid): boolean => body.y > solid.y && body.y - body.h < solid.y + solid.h;

/** Moves a body one step and resolves what it bumps into, sideways first and then up or down. */
export function moveBody(body: Body, solids: readonly Solid[], dt: number): void {
  body.x += body.vx * dt;
  for (const solid of solids) {
    if (!overlapsX(body, solid) || !overlapsY(body, solid)) continue;
    const fromLeft = body.x < solid.x + solid.w / 2;
    body.x = fromLeft ? solid.x - body.w / 2 : solid.x + solid.w + body.w / 2;
    if (fromLeft === body.vx > 0) body.vx = 0;
  }

  const previousY = body.y;
  body.y += body.vy * dt;
  body.ground = null;
  body.bumped = null;
  for (const solid of solids) {
    if (!overlapsX(body, solid)) continue;
    if (body.vy >= 0 && previousY <= solid.y + 0.01 && body.y >= solid.y) {
      body.y = solid.y;
      body.vy = 0;
      body.ground = solid;
    } else if (body.vy < 0 && overlapsY(body, solid)) {
      body.y = solid.y + solid.h + body.h;
      body.vy = 0;
      body.bumped = solid;
    }
  }
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Both boxes are given by their centre and their feet. */
export const touching = (a: Box, b: Box): boolean =>
  Math.abs(a.x - b.x) * 2 < a.w + b.w && a.y > b.y - b.h && a.y - a.h < b.y;

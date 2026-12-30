import { between, type Random } from './random';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  span: number;
  size: number;
  gravity: number;
  color: string;
}

export interface Burst {
  x: number;
  y: number;
  count: number;
  colors: readonly string[];
  speed?: number;
  /** Direction in radians; 0 is right and -PI/2 is up. */
  angle?: number;
  spread?: number;
  gravity?: number;
  life?: number;
  size?: number;
}

const LIMIT = 260;

export class Particles {
  readonly items: Particle[] = [];
  private readonly calm: boolean;
  private readonly random: Random;

  /** `calm` follows the visitor's "reduce motion" preference: nothing is ever created. */
  constructor(calm: boolean, random: Random = Math.random) {
    this.calm = calm;
    this.random = random;
  }

  burst({ x, y, count, colors, speed = 70, angle = -Math.PI / 2, spread = Math.PI * 2, gravity = 260, life = 0.5, size = 2 }: Burst): void {
    if (this.calm) return;
    for (let index = 0; index < count && this.items.length < LIMIT; index += 1) {
      const heading = angle + between(this.random, -spread / 2, spread / 2);
      const force = speed * between(this.random, 0.4, 1);
      const span = life * between(this.random, 0.6, 1.2);
      this.items.push({
        x,
        y,
        vx: Math.cos(heading) * force,
        vy: Math.sin(heading) * force,
        life: span,
        span,
        size: this.random() < 0.4 ? Math.max(1, size - 1) : size,
        gravity,
        color: colors[Math.floor(this.random() * colors.length)],
      });
    }
  }

  update(dt: number): void {
    for (let index = this.items.length - 1; index >= 0; index -= 1) {
      const item = this.items[index];
      item.life -= dt;
      if (item.life <= 0) {
        this.items[index] = this.items[this.items.length - 1];
        this.items.pop();
        continue;
      }
      item.vy += item.gravity * dt;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
    }
  }

  clear(): void {
    this.items.length = 0;
  }
}

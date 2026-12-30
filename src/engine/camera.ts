import { between, type Random } from './random';

/** Where the character stands across the screen: closer to the left, to see what comes next. */
const STANDS = 0.36;
/** And closer still while it is on the spot, if the screen is wide enough to use the rest for something else. */
const ASIDE = 0.22;
const WIDE = 300;

/** Follows the character from a bit ahead. */
export class Camera {
  x = 0;
  previousX = 0;
  shakeX = 0;
  shakeY = 0;
  private trauma = 0;
  private readonly calm: boolean;
  private readonly random: Random;

  constructor(calm: boolean, random: Random = Math.random) {
    this.calm = calm;
    this.random = random;
  }

  private target(focus: number, view: number, width: number, aside = false): number {
    return Math.min(focus - view * (aside && view > WIDE ? ASIDE : STANDS), width - view);
  }

  snap(focus: number, view: number, width: number): void {
    this.x = this.target(focus, view, width);
    this.previousX = this.x;
  }

  /** The places of the world are counted from another point. */
  shift(by: number): void {
    this.x += by;
    this.previousX += by;
  }

  follow(focus: number, view: number, width: number, dt: number, aside = false): void {
    this.previousX = this.x;
    this.x += (this.target(focus, view, width, aside) - this.x) * Math.min(1, dt * (aside ? 6 : 9));
    this.trauma = Math.max(0, this.trauma - dt * 2.6);
    const force = this.trauma * this.trauma * 5;
    this.shakeX = force ? between(this.random, -force, force) : 0;
    this.shakeY = force ? between(this.random, -force, force) : 0;
  }

  shake(amount: number): void {
    if (!this.calm) this.trauma = Math.min(1, this.trauma + amount);
  }
}

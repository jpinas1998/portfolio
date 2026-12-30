/** How fast it goes where the round wants it, and how far each blow throws it, in pixels. */
const SPEED = 190;
const KNOCK = 9;
const SETTLE = 0.16;
/** Where it waits, from the spot of the exercise: whole on the narrowest screen. */
export const WAITS = 96;

/** The machine with everything inside. It carries a light for each repetition that it takes to bring it down. */
export class Boss {
  /** From the spot of the exercise. */
  x = WAITS;
  left: number;
  readonly total: number;
  /** Seconds since the last blow. */
  sinceBlow = Infinity;
  private knock = 0;
  private readonly calm: boolean;

  /** `calm`: it is in its place at once. */
  constructor(total: number, calm = false, beaten = false) {
    this.total = total;
    this.calm = calm;
    this.left = beaten ? 0 : total;
  }

  /** Where it is seen: a blow throws it back and it comes again. */
  get place(): number {
    return this.x + this.knock;
  }

  step(dt: number, target: number): void {
    this.sinceBlow += dt;
    this.knock *= Math.exp(-dt / SETTLE);
    const step = this.calm ? Infinity : SPEED * dt;
    if (this.left) this.x += Math.max(-step, Math.min(step, target - this.x));
  }

  /** `true` with the last one. */
  strike(): boolean {
    this.left = Math.max(0, this.left - 1);
    this.sinceBlow = 0;
    if (!this.calm) this.knock = KNOCK;
    return this.left === 0;
  }

  fall(): void {
    this.left = 0;
    this.sinceBlow = 0;
  }
}

import type { Random } from '../../engine/random';

/** One of the bugs that come for whoever trains. Places are measured from the spot of the exercise. */
export interface Foe {
  kind: 'bug' | 'flaky';
  x: number;
  age: number;
  /** Seconds since a repetition sent it flying. */
  gone: number | null;
}

const FIRST = -104;
const GAP = 22;
const SPEED = 19;
const REACH = 15;
/** Pixels that the rest go back after a repetition and after a bite, and how long it takes. */
const PUSH = 12;
const RETREAT = 64;
const BRAKE = 0.18;

/** As many as repetitions, in a row: each one gets rid of the first. */
export class Swarm {
  readonly foes: Foe[];
  private kick = 0;

  constructor(count: number, random: Random) {
    this.foes = Array.from({ length: count }, (_, index) => ({
      kind: random() < 0.7 ? ('bug' as const) : ('flaky' as const),
      x: FIRST - index * GAP,
      age: random() * 3,
      gone: null,
    }));
  }

  private get first(): Foe | undefined {
    return this.foes.find(({ gone }) => gone === null);
  }

  get left(): number {
    return this.foes.filter(({ gone }) => gone === null).length;
  }

  /** `true` when the first one reaches the character, who is at `target`. It bites, and they all go back. */
  step(dt: number, target: number): boolean {
    this.kick *= Math.exp(-dt / BRAKE);
    for (const foe of this.foes) {
      foe.age += dt;
      if (foe.gone === null) foe.x += (SPEED - this.kick) * dt;
      else foe.gone += dt;
    }
    if ((this.first?.x ?? -Infinity) < target - REACH) return false;
    this.kick = RETREAT / BRAKE;
    return true;
  }

  /** A repetition: the first one flies off. */
  swat(): Foe | null {
    const { first } = this;
    if (!first) return null;
    first.gone = 0;
    this.kick = Math.max(this.kick, PUSH / BRAKE);
    return first;
  }

  /** The stop is over: nobody stays. */
  scatter(): void {
    for (const foe of this.foes) foe.gone ??= 0;
  }
}

import { MOVE, type Player } from './entities/player';

/** Where the character goes after a stop, and in how long. */
export interface Exit {
  x: number;
  time: number;
}

/** Off at a run, down from wherever the movement ended, and at the pace of the next stretch when it gets there. */
export class Departure {
  private readonly from: { x: number; y: number };
  private readonly exit: Exit;
  private time = 0;

  constructor({ x, y }: Player, exit: Exit) {
    this.from = { x, y };
    this.exit = exit;
  }

  /** `true` when it got there. */
  step(dt: number, player: Player): boolean {
    const { from, exit } = this;
    this.time += dt;
    const t = exit.time ? Math.min(1, this.time / exit.time) : 1;
    const eased = t - Math.sin(t * Math.PI * 2) * 0.06;
    const x = from.x + (exit.x - from.x) * eased;
    player.vx = (x - player.x) / dt;
    player.x = x;
    player.y = from.y * (1 - Math.min(1, this.time / 0.25) ** 2);
    if (t < 1) return false;
    Object.assign(player, { y: 0, vx: MOVE.run });
    return true;
  }
}

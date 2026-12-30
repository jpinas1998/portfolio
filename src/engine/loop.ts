/** Physics runs at a fixed 120 Hz and drawing at whatever the screen does, so speed never depends on the machine. */
export const STEP = 1 / 120;
const MAX_FRAME = 0.1;

export class Loop {
  private frame = 0;
  private last = 0;
  private pending = 0;
  private readonly update: (dt: number) => void;
  private readonly render: (alpha: number, elapsed: number) => void;

  constructor(update: (dt: number) => void, render: (alpha: number, elapsed: number) => void) {
    this.update = update;
    this.render = render;
  }

  start(): void {
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private readonly tick = (now: number): void => {
    const elapsed = Math.min(MAX_FRAME, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.pending += elapsed;
    while (this.pending >= STEP) {
      this.update(STEP);
      this.pending -= STEP;
    }
    this.render(this.pending / STEP, elapsed);
    this.frame = requestAnimationFrame(this.tick);
  };
}

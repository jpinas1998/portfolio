/** Things that happen a moment later. While `held`, they wait; once disposed, they never happen. */
export class Timers {
  private readonly running = new Set<ReturnType<typeof setTimeout>>();
  private readonly waiting: (() => void)[] = [];
  private held = false;

  later(delay: number, action: () => void): void {
    const timer = setTimeout(() => {
      this.running.delete(timer);
      if (this.held) this.waiting.push(action);
      else action();
    }, delay);
    this.running.add(timer);
  }

  hold(on: boolean): void {
    this.held = on;
    if (!on) for (const action of this.waiting.splice(0)) action();
  }

  dispose(): void {
    this.running.forEach(clearTimeout);
    this.waiting.length = 0;
  }
}

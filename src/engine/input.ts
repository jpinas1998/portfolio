const ACTIONS = ['left', 'right', 'jump', 'down', 'act'] as const;
export type Action = (typeof ACTIONS)[number];

const KEYS: Record<string, Action> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  ArrowDown: 'down',
  KeyS: 'down',
  KeyE: 'act',
  Enter: 'act',
};

/** The part of a `KeyboardEvent` that matters here. */
export interface KeyLike {
  code: string;
  repeat?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  target?: unknown;
  preventDefault(): void;
}

/** What moves a text up and down. */
const SCROLLING = ['ArrowUp', 'ArrowDown', 'Space'];

const tagOf = (target: unknown): string => (target as { tagName?: string } | null)?.tagName?.toLowerCase() ?? '';

/** A focused control keeps the keys that operate it. */
export function controlTakesKey(event: KeyLike): boolean {
  const tag = tagOf(event.target);
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  if (SCROLLING.includes(event.code) && (event.target as Partial<Element> | null)?.closest?.('[data-reading]')) return true;
  return (tag === 'button' || tag === 'a' || tag === 'summary') && (event.code === 'Enter' || event.code === 'Space');
}

/** Turns keys and touches into actions. The game asks about actions and never learns where they came from. */
export class Input {
  /** With a panel open the game gets nothing. */
  enabled = true;
  private readonly held = new Map<Action, Set<string>>();
  private readonly pressed = new Set<Action>();
  private readonly released = new Set<Action>();

  /** `source`: each key and each finger is one, and each one counts. */
  press(action: Action, source = 'touch'): void {
    if (!this.enabled) return;
    const sources = this.held.get(action) ?? new Set<string>();
    if (!sources.has(source)) this.pressed.add(action);
    sources.add(source);
    this.held.set(action, sources);
  }

  release(action: Action, source = 'touch'): void {
    const sources = this.held.get(action);
    if (sources?.delete(source) && !sources.size) this.released.add(action);
  }

  /** Leaves exactly these actions pressed: for whoever plays without a keyboard. */
  hold(actions: readonly Action[], source = 'auto'): void {
    for (const action of ACTIONS) {
      if (actions.includes(action)) this.press(action, source);
      else this.release(action, source);
    }
  }

  isDown(action: Action): boolean {
    return Boolean(this.held.get(action)?.size);
  }

  wasPressed(action: Action): boolean {
    return this.pressed.has(action);
  }

  wasReleased(action: Action): boolean {
    return this.released.has(action);
  }

  get direction(): -1 | 0 | 1 {
    return (Number(this.isDown('right')) - Number(this.isDown('left'))) as -1 | 0 | 1;
  }

  /** Presses and releases last exactly one step. */
  endStep(): void {
    this.pressed.clear();
    this.released.clear();
  }

  /** A finger that leaves the screen, wherever it is. */
  releaseSource(source: string): void {
    for (const action of ACTIONS) this.release(action, source);
  }

  releaseAll(): void {
    this.held.clear();
    this.endStep();
  }

  keyDown(event: KeyLike): void {
    const action = KEYS[event.code];
    if (!action || !this.enabled || event.ctrlKey || event.metaKey || event.altKey || controlTakesKey(event)) return;
    event.preventDefault();
    if (!event.repeat) this.press(action, event.code);
  }

  keyUp(event: KeyLike): void {
    // macOS says nothing of the keys that are let go while Cmd is down.
    if (event.code.startsWith('Meta')) this.releaseAll();
    const action = KEYS[event.code];
    if (action) this.release(action, event.code);
  }

  /** Losing the window must never leave a key stuck. Returns how to detach. */
  attach(target: EventTarget): () => void {
    const down = (event: Event) => this.keyDown(event as unknown as KeyLike);
    const up = (event: Event) => this.keyUp(event as unknown as KeyLike);
    const drop = () => this.releaseAll();
    target.addEventListener('keydown', down);
    target.addEventListener('keyup', up);
    target.addEventListener('blur', drop);
    return () => {
      target.removeEventListener('keydown', down);
      target.removeEventListener('keyup', up);
      target.removeEventListener('blur', drop);
    };
  }
}

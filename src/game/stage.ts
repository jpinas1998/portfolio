import { Loop } from '../engine/loop';
import { tallestScene } from '../engine/viewport';
import { CUE_TOP } from '../render/cue';
import { SceneRenderer } from '../render/scene';

const MAX_RATIO = 3;
/** Screen pixels over the gauge that the instructions need under the scoreboard: in two lines and in one. */
const ROOM = { ample: 198, tight: 146 };
const LABEL_FONT = '16px "Pixelify Sans Variable"';

interface StageHooks {
  step(dt: number): void;
  draw(alpha: number, elapsed: number): void;
  resized(): void;
}

/** The canvas on the page: its size, its loop and its renderer. The game and the home scene both play on one. */
export class Stage {
  readonly renderer: SceneRenderer;
  private readonly canvas: HTMLCanvasElement;
  private readonly hooks: StageHooks;
  private readonly loop: Loop;
  private readonly observer: ResizeObserver;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, calm: boolean, hooks: StageHooks) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.renderer = new SceneRenderer(canvas, calm);
    this.loop = new Loop(
      (dt) => hooks.step(dt),
      (alpha, elapsed) => hooks.draw(alpha, elapsed),
    );
    this.fit();
    this.observer = new ResizeObserver(() => this.refit());
    this.observer.observe(canvas);
    // Labels are drawn with the page's typeface, which may arrive after the first frame.
    void document.fonts?.load(LABEL_FONT).then(() => this.redraw());
  }

  private fit(): void {
    const { clientWidth, clientHeight, parentElement } = this.canvas;
    const ratio = Math.min(MAX_RATIO, window.devicePixelRatio || 1);
    parentElement?.style.setProperty('--scene-max', `${tallestScene(clientWidth, ratio)}px`);
    this.renderer.resize(clientWidth || 1, clientHeight || 1, ratio);
    const { groundY, viewport } = this.renderer;
    const room = (groundY - CUE_TOP) * viewport.cssScale;
    if (parentElement) parentElement.dataset.room = room >= ROOM.ample ? 'ample' : room >= ROOM.tight ? 'tight' : 'none';
  }

  private refit(): void {
    // Hidden, the canvas measures nothing: keep the last size.
    if (!this.canvas.clientWidth) return;
    this.fit();
    this.hooks.resized();
    this.redraw();
  }

  redraw(): void {
    if (!this.disposed) this.hooks.draw(1, 0);
  }

  start(): void {
    this.loop.start();
  }

  stop(): void {
    this.loop.stop();
  }

  dispose(): void {
    this.disposed = true;
    this.loop.stop();
    this.observer.disconnect();
  }
}

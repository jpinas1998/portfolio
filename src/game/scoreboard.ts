import type { SkillId } from '../content/skills';
import type { Copy } from '../i18n/text';
import type { StopRun } from './save';
import { multiplierFor } from './score';

/** Something short that floats up from where it happened: a text, or what goes on the bar. */
export interface Popup {
  x: number;
  y: number;
  text?: Copy;
  prize?: SkillId | 'medal';
  tone: 'good' | 'bad';
  /** Seconds on screen. */
  age: number;
}

export const POPUP_TIME = 1.3;

/** Repetitions, streak and "no reps" of the stop being played, and what announces them. */
export class Scoreboard {
  readonly popups: Popup[] = [];
  run: StopRun;
  streak: number;

  constructor(run: StopRun, streak: number) {
    this.run = run;
    this.streak = streak;
  }

  /** `counts`: once a stop is finished, or before the first move, the clock is stopped. */
  tick(dt: number, counts: boolean): void {
    if (counts && !this.run.result) this.run.time += dt;
    for (const popup of this.popups) popup.age += dt;
    while (this.popups.length && this.popups[0].age > POPUP_TIME) this.popups.shift();
  }

  add(reps: number, x: number, y: number): void {
    this.streak += 1;
    const total = reps * multiplierFor(this.streak);
    this.run.reps += total;
    this.popups.push({ x, y, text: `+${total}`, tone: 'good', age: 0 });
  }

  noRep(x: number, y: number): void {
    this.streak = 0;
    this.run.noReps += 1;
    this.popups.push({ x, y, text: 'No rep', tone: 'bad', age: 0 });
  }

  /** In an arc over the character, on their way to the bar. */
  load(prizes: readonly (SkillId | 'medal')[], x: number, y: number): void {
    prizes.forEach((prize, index) => {
      const turn = (index - (prizes.length - 1) / 2) * 0.42;
      this.popups.push({ x: x + Math.sin(turn) * 52, y: y - Math.cos(turn) * 34, prize, tone: 'good', age: 0 });
    });
  }
}

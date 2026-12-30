import type { Action, Input } from '../../engine/input';
import type { Copy } from '../../i18n/text';

export type Zone = readonly [from: number, to: number];

/** What the gauge over the character has to show. */
export type Cue =
  /** One press in each zone, in order; `from` and `to` are those of the next one. With `beats`, lamps instead of a gauge. */
  | { kind: 'track'; position: number; from: number; to: number; zones: readonly Zone[]; hits: number; beats?: number }
  | { kind: 'fill'; level: number; from: number; to: number }
  | { kind: 'stroke'; level: number }
  | { kind: 'turns'; keys: readonly [Action, Action]; next: number; level: number }
  /** `hidden`: they have to be remembered. */
  | { kind: 'moves'; moves: readonly Action[]; entered: number; hidden: boolean }
  /** From -1 to 1, and how far from the middle it still counts. */
  | { kind: 'balance'; value: number; zone: number }
  /** Left or right, and which one is right. */
  | { kind: 'choose'; options: readonly [Copy, Copy]; answer: 0 | 1; wrong: boolean };

/** `step` is progress inside a repetition: it sounds, but it does not count. */
export type Outcome = 'rep' | 'miss' | 'step' | null;

export type ExerciseControls = Pick<Input, 'wasPressed' | 'wasReleased' | 'isDown'>;

export interface Exercise {
  readonly total: number;
  readonly done: number;
  readonly cue: Cue;
  /** Phase of the movement, from 0 to 1, to draw the character. */
  readonly motion: number;
  /** Repetitions counting the one under way: whoever moves forward while training goes by this. */
  readonly progress: number;
  /** Pixels that the character is off its place, to one side or the other. */
  readonly aside?: number;
  update(dt: number, controls: ExerciseControls): Outcome;
}

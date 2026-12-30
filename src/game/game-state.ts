import type { SkinId } from '../art/skins';
import type { SoundSettings } from '../audio';
import type { Lang } from '../i18n/text';
import type { Course } from './course';
import type { Result, Save, SaveFile } from './save';
import type { AchievementId } from './score';
import type { WorldPhase } from './world';

export interface GameState {
  /** Position of the chapter in the game, and of the stop in the whole circuit. */
  level: number;
  stop: number;
  /** Position of the round in its workout: most have only one. */
  round: number;
  /** One for each stop of the circuit. */
  results: readonly (Result | null)[];
  /** `over`: there is nothing left to do. */
  phase: WorldPhase | 'over';
  /** Repetitions of the movement. */
  done: number;
  total: number;
  /** Somebody is showing the movement: it starts with any key. */
  waiting: boolean;
  canSkip: boolean;
  /** Playing time, in whole seconds. */
  seconds: number;
  /** Seconds behind the best time, if there is one. */
  gap: number | null;
  kg: number;
  /** Nobody has moved yet since the page was opened. */
  still: boolean;
  toasts: { id: number; achievement: AchievementId }[];
  sound: SoundSettings;
  skin: SkinId;
  /** Goes up when saved progress changes, so that panels read it again. */
  revision: number;
}

export interface GameOptions {
  save: SaveFile;
  level: number;
  /** Only the highlights. */
  quick?: boolean;
  lang: Lang;
  calm: boolean;
  onChapter(id: string): void;
  onFinish(): void;
  /** The window lost focus or the tab was hidden. */
  onAway(): void;
}

/** With a panel the music goes on, lower; with the menu or away from the page it stops. */
export type PauseReason = 'panel' | 'menu' | 'away' | 'covered';

export const initialState = ({ sound, skin }: Save): GameState => ({
  level: 0,
  stop: 0,
  round: 0,
  results: [],
  phase: 'run',
  done: 0,
  total: 1,
  waiting: false,
  canSkip: false,
  seconds: 0,
  gap: null,
  kg: 0,
  still: true,
  toasts: [],
  sound: { ...sound },
  skin,
  revision: 0,
});

/** What changes from one step to the next. */
export function progressOf({ at, over, stop, world }: Course): Pick<GameState, 'level' | 'stop' | 'round' | 'phase' | 'done' | 'total' | 'waiting' | 'canSkip'> {
  const { training, exercise, phase } = world;
  const finished = phase === 'read' || phase === 'leave';
  return {
    level: stop.level,
    stop: at,
    round: training.at,
    phase: over ? 'over' : phase,
    done: exercise ? training.done : Number(finished),
    total: exercise ? training.total : 1,
    waiting: world.waiting,
    canSkip: world.canSkip,
  };
}

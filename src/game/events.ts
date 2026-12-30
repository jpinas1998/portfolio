import type { PlayerEvent } from './entities/player';
import type { Stance } from './exercises/registry';
import type { Look } from './level/build';
import type { Result } from './save';

interface At {
  x: number;
  y: number;
}

/** Everything that happens in the world. Sound, particles, the scoreboard and the panels hang from here. */
export type GameEvent = At &
  (
    | { type: PlayerEvent | 'step'; surface?: Look }
    | { type: 'hurt' | 'no-rep' | 'secret' | 'finish' }
    | { type: 'stomp'; enemy: 'bug' | 'flaky' }
    | { type: 'legacy-warning' | 'legacy-land' | 'spring' }
    /** The giant fell flat. */
    | { type: 'trip' }
    | { type: 'exercise-start' }
    | { type: 'effort' | 'rep'; stance: Stance; done: boolean }
    /** Another round of the same workout. */
    | { type: 'round' }
    /** A repetition that the boss takes, and the last one. */
    | { type: 'blow' | 'collapse' }
    /** A repetition got rid of one of the bugs that were coming. */
    | { type: 'swat' }
    /** The stop is finished: its text is whole. */
    | { type: 'stop'; result: Result }
    /** After the last one, somebody wants to see how it went. */
    | { type: 'result' }
    /** It has been read: the character runs on. */
    | { type: 'leave' }
    /** It got where it was going. */
    | { type: 'left' }
    /** Another stop begins. `jump`: it was not the next one along the way. */
    | { type: 'move'; chapter: boolean; jump: boolean }
  );

export type GameEventType = GameEvent['type'];

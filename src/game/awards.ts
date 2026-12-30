import type { GameAudio } from '../audio';
import type { Stop } from './circuit';
import type { GameState } from './game-state';
import type { SaveFile } from './save';
import { newAchievements } from './score';
import type { Store } from './store';
import type { Timers } from './timers';

const TOAST_MS = 4600;

interface AwardsOptions {
  save: SaveFile;
  /** All the stops there are, also in the quick course: achievements are about them. */
  circuit: readonly Stop[];
  store: Store<GameState>;
  audio: GameAudio;
  timers: Timers;
}

/** Keeps the achievements just earned and tells about them for a few seconds. */
export class Awards {
  private readonly options: AwardsOptions;
  private lastId = 0;

  constructor(options: AwardsOptions) {
    this.options = options;
  }

  check(): void {
    const { save, circuit, store, audio, timers } = this.options;
    const fresh = newAchievements(save.data, circuit);
    if (!fresh.length) return;
    save.data.achievements.push(...fresh);
    save.write();
    audio.play('achievement');
    const toasts = fresh.map((achievement) => ({ id: (this.lastId += 1), achievement }));
    store.set({ toasts: [...store.get().toasts, ...toasts], revision: store.get().revision + 1 });
    timers.later(TOAST_MS, () => store.set({ toasts: store.get().toasts.filter((toast) => !toasts.includes(toast)) }));
  }
}

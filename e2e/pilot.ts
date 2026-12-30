import type { Snapshot } from './support';

export interface Goal {
  /** Plays until one of these phases… */
  phases?: readonly Snapshot['phase'][];
  /** …or until it is in another stop… */
  next?: boolean;
  /** …or until there are so many repetitions. */
  reps?: number;
  seconds?: number;
}

/**
 * Runs inside the page and plays with the keyboard, frame by frame: it reads the gauge and presses what it asks for.
 * From outside the browser, the green would be gone by the time the key got there.
 */
export const pilot = ({ phases = ['over'], next = false, reps = Infinity, seconds = 30 }: Goal): Promise<Snapshot> =>
  new Promise((resolve, reject) => {
    const CODES = { act: 'KeyE', jump: 'Space', left: 'ArrowLeft', right: 'ArrowRight', down: 'ArrowDown' } as const;
    type Key = keyof typeof CODES;
    const game = (window as unknown as { backendWod: { state(): Snapshot } }).backendWod;
    const from = game.state().stop;
    const down = new Set<Key>();
    const start = performance.now();
    let tapped = -Infinity;
    let jumpUntil = 0;
    const send = (type: 'keydown' | 'keyup', key: Key) => window.dispatchEvent(new KeyboardEvent(type, { code: CODES[key], bubbles: true }));
    const hold = (keys: Key[]) => {
      for (const key of [...down]) {
        if (keys.includes(key)) continue;
        down.delete(key);
        send('keyup', key);
      }
      for (const key of keys) {
        if (down.has(key)) continue;
        down.add(key);
        send('keydown', key);
      }
    };
    /** Down for a moment, and up for as long. */
    const tap = (key: Key, now: number, every = 130): Key[] => {
      if (down.has(key)) return now - tapped < every / 2 ? [key] : [];
      if (now - tapped < every) return [];
      tapped = now;
      return [key];
    };
    const run = ({ player, spot, enemies }: Snapshot, now: number): Key[] => {
      const ahead = enemies.some(({ kind, x }) => kind !== 'legacy' && x > player.x && x < player.x + 42);
      if (player.grounded && (ahead || (Math.abs(player.vx) < 20 && player.x > spot.from + 8))) jumpUntil = now + 220;
      return now < jumpUntil ? ['right', 'jump'] : ['right'];
    };
    const train = ({ cue, exercise, celebrating, waiting }: Snapshot, now: number): Key[] => {
      const main: Key = exercise === 'squat' ? 'down' : exercise === 'rope-climb' ? 'jump' : 'act';
      if (!cue || celebrating) return [];
      // Any key ends the demonstration, and these do not say which one until they move.
      if (waiting && ['track', 'fill', 'balance'].includes(cue.kind)) return tap(main, now, 200);
      if (cue.kind === 'track') return cue.position > cue.from + 0.03 && cue.position < cue.to - 0.05 ? tap(main, now, 110) : [];
      if (cue.kind === 'fill') return cue.level < (cue.from + cue.to) / 2 - 0.02 ? [main] : [];
      if (cue.kind === 'balance') return Math.abs(cue.value) < 0.12 ? [] : [cue.value > 0 ? 'left' : 'right'];
      if (cue.kind === 'choose') return tap(cue.answer ? 'right' : 'left', now, 400);
      if (cue.kind === 'stroke') return tap(main, now, 120);
      return tap(cue.kind === 'turns' ? cue.keys[cue.next] : cue.moves[cue.entered], now, 160);
    };
    const step = (now: number) => {
      const state = game.state();
      if (phases.includes(state.phase) || (next && state.stop !== from) || (state.phase === 'train' && state.done >= reps)) {
        hold([]);
        resolve(state);
        return;
      }
      if (now - start > seconds * 1000) {
        hold([]);
        reject(new Error(`${state.stops[state.stop].key}: ${state.phase} at ${Math.round(state.player.x)}, ${state.done}/${state.total}`));
        return;
      }
      hold(state.phase === 'run' ? run(state, now) : state.phase === 'train' ? train(state, now) : state.phase === 'read' ? tap('right', now, 300) : []);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

import { useEffect, type PointerEvent } from 'react';
import type { Action, Input } from '../../engine/input';
import type { Stop } from '../../game/circuit';
import { roundAt } from '../../game/exercises/rounds';
import type { GameState } from '../../game/game-state';
import { useCopy } from '../../i18n/lang';
import type { Copy } from '../../i18n/text';
import { ui } from '../../i18n/ui';
import { Icon, type IconName } from '../parts/Icon';
import '../../styles/pad.css';

const BUTTONS: Record<Action, readonly [Copy, IconName]> = {
  left: [ui.left, 'left'],
  right: [ui.right, 'right'],
  down: [ui.down, 'down'],
  act: [ui.act, 'act'],
  jump: [ui.jump, 'up'],
};
const finger = ({ pointerId }: { pointerId: number }) => `touch${pointerId}`;
const RUNNING: readonly Action[] = ['right', 'jump'];
const GOING_ON: readonly Action[] = ['right'];

interface PadProps {
  input: Input;
  stop: Stop;
  state: GameState;
}

/** Touch controls, lit when it is their turn. A finger that slides off a button lets it go, as with a real one. */
export function Pad({ input, stop, state: { phase, round } }: PadProps) {
  const tr = useCopy();
  const { keys } = roundAt(stop.exercise, round);
  const lit = phase === 'train' ? keys : phase === 'run' ? RUNNING : GOING_ON;
  // Its button may be gone by the time the finger leaves: from one round to the next they change.
  useEffect(() => {
    const leave = (event: globalThis.PointerEvent) => input.releaseSource(finger(event));
    const types = ['pointerup', 'pointercancel'] as const;
    for (const type of types) window.addEventListener(type, leave);
    return () => {
      for (const type of types) window.removeEventListener(type, leave);
    };
  }, [input]);
  const button = (action: Action) => {
    const [label, icon] = BUTTONS[action];
    return (
      <button
        key={action}
        type="button"
        className="pad-button"
        data-action={action}
        data-lit={lit.includes(action)}
        aria-label={tr(label)}
        tabIndex={-1}
        onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
          event.preventDefault();
          // The browser would keep sending events here even after sliding to the next button.
          event.currentTarget.releasePointerCapture(event.pointerId);
          input.press(action, finger(event));
        }}
        onPointerEnter={(event) => event.buttons > 0 && input.press(action, finger(event))}
        onPointerLeave={(event) => input.release(action, finger(event))}
        onContextMenu={(event) => event.preventDefault()}
      >
        <Icon name={icon} />
      </button>
    );
  };
  return (
    <div className="pad">
      <div className="pad-side">{(['left', 'right'] as const).map(button)}</div>
      <div className="pad-side">{([keys.includes('down') ? 'down' : 'act', 'jump'] as const).map(button)}</div>
    </div>
  );
}

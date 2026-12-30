import { useCopy } from '../../i18n/lang';
import { t, type Copy } from '../../i18n/text';
import { ui } from '../../i18n/ui';
import { Icon, type IconName } from '../parts/Icon';

const SPACE = t('Space', 'Espacio');
/** What it does, its keys and its buttons on a touch screen. */
const ROWS: readonly [Copy, readonly Copy[], readonly IconName[]][] = [
  [ui.controlMove, ['←', '→', 'A', 'D'], ['left', 'right']],
  [ui.controlJump, [SPACE, '↑', 'W'], ['up']],
  [ui.controlAct, ['E', 'Enter'], ['act']],
  [ui.controlDown, ['↓', 'S'], ['down']],
  [ui.controlPause, ['Esc', 'P'], ['pause']],
  [ui.controlMute, ['M'], ['sound']],
  [ui.terminal, ['º', '`'], []],
];

export function Controls() {
  const tr = useCopy();
  return (
    <dl className="controls">
      {ROWS.map(([what, keys, buttons]) => (
        <div key={tr(what)} data-touch={buttons.length > 0}>
          <dt>{tr(what)}</dt>
          <dd className="controls-keys">
            {keys.map((key) => (
              <kbd key={tr(key)}>{tr(key)}</kbd>
            ))}
          </dd>
          <dd className="controls-touch" aria-hidden="true">
            {buttons.map((name) => (
              <kbd key={name}>
                <Icon name={name} />
              </kbd>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

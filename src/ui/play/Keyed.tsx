import { Fragment } from 'react';
import { useCopy } from '../../i18n/lang';
import { t, type Copy } from '../../i18n/text';
import { Icon, type IconName } from '../parts/Icon';

const KEYS: Record<string, readonly [key: Copy, button: IconName]> = {
  act: ['E', 'act'],
  jump: [t('Space', 'Espacio'), 'up'],
  left: ['←', 'left'],
  right: ['→', 'right'],
  down: ['↓', 'down'],
};

/** Copy with `{act}`, `{jump}`… in it: each one is the key or, on a touch screen, a picture of its button. */
export function Keyed({ text }: { text: Copy }) {
  const tr = useCopy();
  return tr(text)
    .split(/\{(\w+)\}/)
    .map((part, index) => {
      const key = index % 2 ? KEYS[part] : undefined;
      if (!key) return <Fragment key={index}>{part}</Fragment>;
      return (
        <kbd key={index}>
          <span>{tr(key[0])}</span>
          <Icon name={key[1]} />
        </kbd>
      );
    });
}

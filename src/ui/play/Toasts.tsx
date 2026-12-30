import type { GameState } from '../../game/game-state';
import { SKINS } from '../../art/skins';
import { ACHIEVEMENTS } from '../../game/score';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';

export function Toasts({ toasts }: { toasts: GameState['toasts'] }) {
  const tr = useCopy();
  return (
    <ul className="toasts" aria-live="polite">
      {toasts.map(({ id, achievement }) => {
        const { name, skin } = ACHIEVEMENTS[achievement];
        return (
          <li key={id}>
            <strong>{tr(name)}</strong>
            <span>{skin ? `${tr(ui.newSkin)}: ${tr(SKINS[skin].name)}` : tr(ui.newAchievement)}</span>
          </li>
        );
      })}
    </ul>
  );
}

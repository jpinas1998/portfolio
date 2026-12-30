import type { Game } from '../../game/game';
import { ACHIEVEMENTS, achievementsFor } from '../../game/score';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { Icon } from '../parts/Icon';

export function Achievements({ game }: { game: Game }) {
  const tr = useCopy();
  const save = game.save.data;
  return (
    <ul className="achievements">
      {achievementsFor(save, game.circuit).map((id) => {
        const earned = save.achievements.includes(id);
        return (
          <li key={id} data-earned={earned}>
            {earned ? <Icon name="check" /> : <span className="visually-hidden">{tr(ui.locked)}</span>}
            <strong>{tr(ACHIEVEMENTS[id].name)}</strong>
            <span>{tr(ACHIEVEMENTS[id].how)}</span>
          </li>
        );
      })}
    </ul>
  );
}

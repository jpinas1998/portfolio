import { useEffect } from 'react';
import type { Chapter } from '../../content';
import type { Game } from '../../game/game';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { Panel } from '../parts/Panel';
import { SkillList } from '../parts/Plate';

interface StationPanelProps {
  game: Game;
  chapter: Chapter;
  index: number;
  onMove(index: number): void;
  onClose(): void;
}

export function StationPanel({ game, chapter, index, onMove, onClose }: StationPanelProps) {
  const tr = useCopy();
  const station = chapter.stations[index];
  const { name, org, role, place, period, summary, wins, details, stack, links } = station;
  useEffect(() => game.markRead(chapter.id, station.id), [game, chapter, station]);

  const facts = [org ?? chapter.name, role ?? chapter.role, place, period ?? chapter.period].filter((fact) => fact !== undefined);
  return (
    <Panel title={tr(name)} onClose={onClose} className="station-panel">
      <ul className="facts">
        {facts.map((fact) => (
          <li key={tr(fact)}>{tr(fact)}</li>
        ))}
      </ul>
      <p className="lead">{tr(summary)}</p>
      {wins && (
        <ul className="wins">
          {wins.map((win) => (
            <li key={tr(win)}>{tr(win)}</li>
          ))}
        </ul>
      )}
      <h3>{tr(ui.theWork)}</h3>
      <ul className="details">
        {details.map((detail) => (
          <li key={tr(detail)}>{tr(detail)}</li>
        ))}
      </ul>
      {stack && (
        <>
          <h3>{tr(ui.usedHere)}</h3>
          <SkillList skills={stack} label={tr(ui.usedHere)} />
        </>
      )}
      {links?.map(({ href, label }) => (
        <a key={href} href={href}>
          {tr(label)}
        </a>
      ))}
      {chapter.stations.length > 1 && (
        <nav className="station-nav" aria-label={tr(chapter.name)}>
          {chapter.stations.map((other, position) => (
            <button
              key={other.id}
              type="button"
              className="button"
              aria-current={position === index}
              onClick={() => onMove(position)}
            >
              {tr(other.name)}
            </button>
          ))}
        </nav>
      )}
    </Panel>
  );
}

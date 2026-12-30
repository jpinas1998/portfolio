import { useEffect, useRef, useState } from 'react';
import type { Game } from '../../game/game';
import { isRead } from '../../game/score';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { Icon } from '../parts/Icon';

interface MapTabProps {
  game: Game;
  current: number;
  onChapter(level: number): void;
  onStation(level: number, index: number): void;
}

export function MapTab({ game, current, onChapter, onStation }: MapTabProps) {
  const tr = useCopy();
  const save = game.save.data;
  const here = useRef<HTMLLIElement>(null);
  /** The chapter that would be played again: it has to be asked for twice. */
  const [sure, setSure] = useState<number | null>(null);
  useEffect(() => {
    here.current?.scrollIntoView({ block: 'start' });
  }, []);
  return (
    <ol className="map">
      {game.levels.map((chapter, level) => {
        const stops = game.course.stops.filter((stop) => stop.level === level);
        const finished = stops.filter(({ key }) => game.save.race.stops[key]?.result).length;
        const cleared = finished === stops.length;
        return (
          <li key={chapter.id} ref={level === current ? here : null} data-current={level === current} data-cleared={cleared}>
            <div className="map-chapter">
              <h3>{tr(chapter.name)}</h3>
              <p>{tr(chapter.role)}</p>
              <p className="map-progress">{tr(chapter.period)}</p>
              <p className="map-progress">
                {finished}/{stops.length} {tr(ui.stopsDone)}
              </p>
              {level === current && !cleared ? (
                <p className="map-here">{tr(ui.here)}</p>
              ) : (
                <button type="button" className="button" onClick={() => (cleared && sure !== level ? setSure(level) : onChapter(level))}>
                  {tr(!cleared ? ui.goToChapter : sure === level ? ui.repeatSure : ui.repeatChapter)}
                </button>
              )}
            </div>
            <ul className="map-stations">
              {stops.map((stop) => (
                <li key={stop.key}>
                  <button type="button" onClick={() => onStation(level, stop.index)}>
                    <span>{tr(stop.station.name)}</span>
                    {isRead(save, stop) ? <Icon name="check" /> : <small>{tr(ui.unread)}</small>}
                  </button>
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}

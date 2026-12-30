import type { Stop } from '../../game/circuit';
import type { GameState } from '../../game/game-state';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';

interface ProgressProps {
  stops: readonly Stop[];
  state: GameState;
}

/** A mark for each stop, in groups by chapter and with its year. The shape tells how it went; the colour only underlines it. */
export function Progress({ stops, state: { results, stop: current, phase } }: ProgressProps) {
  const tr = useCopy();
  const chapters = [...new Set(stops.map(({ chapter }) => chapter))];
  const finished = results.filter(Boolean).length;
  const markOf = (index: number) => results[index] ?? (index === current && phase !== 'over' ? 'current' : 'pending');
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label={tr(ui.progress)}
      aria-valuemin={0}
      aria-valuemax={stops.length}
      aria-valuenow={finished}
      aria-valuetext={`${finished}/${stops.length}`}
    >
      {chapters.map((chapter) => (
        <span key={chapter.id} style={{ flexGrow: stops.filter((stop) => stop.chapter === chapter).length }}>
          <small aria-hidden="true">{chapter.since?.slice(0, 4)}</small>
          {stops.map((stop, index) => stop.chapter === chapter && <i key={stop.key} data-state={markOf(index)} />)}
        </span>
      ))}
    </div>
  );
}

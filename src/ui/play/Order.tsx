import type { Stop } from '../../game/circuit';
import { exerciseOf } from '../../game/exercises/registry';
import { roundAt, roundsOf } from '../../game/exercises/rounds';
import type { GameState } from '../../game/game-state';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { Keyed } from './Keyed';

/** Which movement it is and how it is done, over the character from the moment the run to it starts. */
export function Order({ stop, state: { phase, still, stop: at, round, results, done, total } }: { stop: Stop; state: GameState }) {
  const tr = useCopy();
  if (phase !== 'run' && phase !== 'train') return null;
  const training = phase === 'train';
  const { name, hint } = training ? roundAt(stop.exercise, round) : exerciseOf(stop.exercise);
  const rounds = training ? roundsOf(stop.exercise).length : 1;
  // The very first time, one has to know how to get there.
  const learning = still && !training;
  const finished = training && done >= total;
  return (
    <p className="order" key={learning ? 'learning' : `${at}/${round}`} data-finished={finished}>
      <strong>{tr(learning ? ui.howTo : name)}</strong>{' '}
      {!learning && (
        <small data-round={rounds > 1}>
          {rounds > 1 ? `${tr(ui.round)} ${round + 1}/${rounds}` : `${at + 1}/${results.length}`}
        </small>
      )}{' '}
      <span>
        <Keyed text={learning ? ui.howToRun : finished ? ui.wellDone : hint} />
      </span>
    </p>
  );
}

import type { Chapter } from '../../content';
import { profile } from '../../content/profile';
import type { Stop } from '../../game/circuit';
import { exerciseOf } from '../../game/exercises/registry';
import { roundAt, roundsOf } from '../../game/exercises/rounds';
import type { GameState } from '../../game/game-state';
import { wordsShown } from '../../game/reveal';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { Keyed } from './Keyed';
import '../../styles/sign.css';

interface SignProps {
  state: GameState;
  chapter: Chapter;
  stop: Stop;
}

/** The project that is won here: its name from the start, and its text word by word with each repetition. */
export function Sign({ state, chapter, stop: { station } }: SignProps) {
  const tr = useCopy();
  const { phase, done, total, still, results, stop } = state;
  // Before the first step, what all this is about.
  const opening = still && phase === 'run' && !results.some(Boolean);
  const words = tr(opening ? profile.journey.text : station.summary).split(' ');
  const shown = opening ? words.length : phase === 'run' ? 0 : wordsShown(words.length, done, total);
  const left = phase === 'run' ? 0 : total - done;
  return (
    <section className="sign" key={opening ? 'opening' : stop} aria-hidden={!opening}>
      <p className="sign-where" data-chapter={!opening && !station.org}>
        {opening ? profile.name : tr(station.org ?? chapter.name)}
      </p>
      <h2>{tr(opening ? profile.journey.title : station.name)}</h2>
      <p className="sign-text">
        {words.map((word, index) => (
          <span key={index} data-hidden={index >= shown}>
            {word}{' '}
          </span>
        ))}
      </p>
      {!opening && (
        <p className="sign-left">{left ? tr(left === 1 ? ui.repToRead : ui.repsToRead).replace('{n}', String(left)) : tr(phase === 'run' ? ui.trainToRead : ui.wellDone)}</p>
      )}
    </section>
  );
}

/**
 * For a screen reader: what to do on the way, and the text once, when it is whole. It is there from the start, empty,
 * because many of them do not read what was born with its text.
 */
export function Announcement({ stop: { station, exercise }, state: { phase, round, still }, whole }: { stop: Stop; state: GameState; whole: boolean }) {
  const tr = useCopy();
  const rounds = phase === 'train' ? roundsOf(exercise).length : 1;
  const { name, hint } = rounds > 1 ? roundAt(exercise, round) : exerciseOf(exercise);
  return (
    <p className="visually-hidden" aria-live="polite" aria-atomic="true">
      {still && !whole ? null : whole ? (
        tr(station.summary)
      ) : (
        <>
          {rounds > 1 ? `${tr(ui.round)} ${round + 1}/${rounds}` : tr(station.name)}. {tr(name)}: <Keyed text={hint} />
        </>
      )}
    </p>
  );
}

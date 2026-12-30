import type { Chapter } from '../../content';
import type { Stop } from '../../game/circuit';
import { exerciseOf } from '../../game/exercises/registry';
import type { GameState } from '../../game/game-state';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { SkillList } from '../parts/Plate';
import { Gap } from './Gap';
import { HudButton } from './HudButton';
import '../../styles/card.css';

interface CardProps {
  state: GameState;
  chapter: Chapter;
  stop: Stop;
  onNext(): void;
  onResult(): void;
  onRestart(): void;
}

/** The prize for a workout: the whole project, for as long as the player wants to read it. */
export function Card({ state: { phase, results, stop: at, gap }, chapter, stop, onNext, onResult, onRestart }: CardProps) {
  const tr = useCopy();
  const { name, org, role, period, summary, wins, details, stack } = stop.station;
  const skipped = results[at] === 'scaled';
  const over = phase === 'over';
  const facts = [org ?? chapter.name, role ?? chapter.role, period ?? chapter.period];
  return (
    <section className="card" data-phase={phase} aria-label={tr(name)}>
      <p className="card-done" data-skipped={skipped}>
        <strong>{tr(skipped ? ui.cardSkipped : ui.wellDone)}</strong> <span>{tr(exerciseOf(stop.exercise).name)}</span>
        {gap !== null && <Gap seconds={gap} />}
      </p>
      {/* On a phone it can be moved, also with the keys. */}
      <div className="card-body" data-reading tabIndex={0} role="group" aria-label={tr(ui.theWork)}>
        <h2>{tr(name)}</h2>
        <ul className="card-facts">
          {facts.map((fact) => (
            <li key={tr(fact)}>{tr(fact)}</li>
          ))}
        </ul>
        <p className="card-text">{tr(summary)}</p>
        {wins && (
          <ul className="card-wins">
            {wins.map((win) => (
              <li key={tr(win)}>{tr(win)}</li>
            ))}
          </ul>
        )}
        <ul className="card-details">
          {details.map((detail) => (
            <li key={tr(detail)}>{tr(detail)}</li>
          ))}
        </ul>
        {stack && (
          <div className="card-stack">
            <h3>{tr(ui.usedHere)}</h3>
            <SkillList skills={stack} label={tr(ui.usedHere)} />
          </div>
        )}
      </div>
      <p className="card-buttons">
        <HudButton className="card-next" onClick={over ? onResult : onNext}>
          {tr(over ? ui.seeResult : ui.goOn)} <kbd aria-hidden="true">→</kbd>
        </HudButton>
        {over && <HudButton className="card-again" onClick={onRestart}>{tr(ui.again)}</HudButton>}
      </p>
    </section>
  );
}

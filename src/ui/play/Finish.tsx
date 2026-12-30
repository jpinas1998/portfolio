import { profile } from '../../content/profile';
import { barbellKg } from '../../content/skills';
import type { Game } from '../../game/game';
import { FINAL_LEVELS, finalLevel, isRead, tally, timeCap } from '../../game/score';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { Barbell } from '../parts/Barbell';
import { Panel } from '../parts/Panel';
import { Phone } from '../parts/Phone';
import { reducedMotion } from '../motion';
import { clock } from './clock';
import { Gap } from './Gap';
import { ResultPicture } from './ResultPicture';
import '../../styles/finish.css';

interface FinishProps {
  game: Game;
  onClose(): void;
  onRestart(): void;
  onCv(): void;
  onStation(level: number, index: number): void;
  /** From the quick course, the whole one. */
  onWhole(): void;
}

/** Against the best time, for whoever has just finished in one go. */
function Race({ outcome }: { outcome: Game['course']['outcome'] }) {
  const tr = useCopy();
  if (!outcome) return null;
  const { best, gap } = outcome;
  return (
    <p className="finish-race">
      {gap === null ? (
        <>
          <strong>{tr(ui.firstBest)}</strong> {!reducedMotion() && tr(ui.firstGhost)}
        </>
      ) : (
        <>
          {best && <strong>{tr(ui.newBest)}</strong>} <Gap seconds={gap} />
        </>
      )}
    </p>
  );
}

export function Finish({ game, onClose, onRestart, onCv, onStation, onWhole }: FinishProps) {
  const tr = useCopy();
  const { course, quick } = game;
  const { view: save, race, data } = game.save;
  const { stops, id, outcome } = course;
  const total = tally(save, stops);
  const result = finalLevel(save, stops, quick);
  const missing = total.stops.total - total.stops.finished;
  const weight = `${barbellKg(total.skills)} kg`;
  const unread = stops.filter((stop) => !isRead(save, stop));

  const figures = [
    [ui.time, `${clock(total.time)} / ${clock(timeCap(stops.length, quick))}`],
    [ui.reps, total.reps],
    [ui.weight, weight],
    [ui.plates, `${total.skills.length}/${total.skillTotal}`],
    ...(total.medalTotal ? [[ui.medals, `${total.medals}/${total.medalTotal}`] as const] : []),
    [ui.projects, `${total.read}/${stops.length}`],
    [ui.noReps, total.noReps],
    ...(race.best?.course === id ? [[ui.finishBest, clock(race.best.time)] as const] : []),
  ] as const;

  return (
    <Panel title={tr(result ? ui.finishTitle : ui.finishPending)} onClose={onClose} closeLabel={tr(ui.close)} className="finish-panel">
      {result ? (
        <p className="finish-level">
          <strong>{FINAL_LEVELS[result].name}</strong> {tr(FINAL_LEVELS[result].note)}
        </p>
      ) : (
        <p className="finish-level">
          <strong>{missing}</strong> {tr(missing === 1 ? ui.finishMissingOne : ui.finishMissing)}
        </p>
      )}
      <Race outcome={outcome} />
      <p className="actions">
        <a className="button button-main" href={`mailto:${profile.email}`}>
          {tr(ui.writeMe)}
        </a>
        <button type="button" className="button" onClick={onCv}>
          {tr(ui.readCv)}
        </button>
        {quick && (
          <button type="button" className="button" onClick={onWhole}>
            {tr(ui.wholeCourse)}
          </button>
        )}
      </p>
      {!result && <Barbell skills={total.skills} />}
      <ResultPicture
        level={result && FINAL_LEVELS[result].name}
        figures={[
          [tr(ui.time), clock(total.time)],
          [tr(ui.weight), weight],
        ]}
        skin={data.skin}
        skills={total.skills}
      />
      <dl className="finish-figures">
        {figures.map(([name, value]) => (
          <div key={tr(name)}>
            <dt>{tr(name)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="finish-note">{tr(ui.barNote)}</p>
      <p className="finish-links">
        <a href={profile.linkedin}>LinkedIn</a>
        <a href={profile.github}>GitHub</a>
        <Phone className="link" />
        <button type="button" className="link" onClick={onRestart}>
          {tr(ui.again)}
        </button>
      </p>
      {unread.length ? (
        <>
          <h3>{tr(ui.finishUnread)}</h3>
          <ul className="finish-unread">
            {unread.map(({ key, level, station, index }) => (
              <li key={key}>
                <button type="button" className="button" onClick={() => onStation(level, index)}>
                  {tr(station.name)}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>{tr(ui.finishAllRead)}</p>
      )}
    </Panel>
  );
}

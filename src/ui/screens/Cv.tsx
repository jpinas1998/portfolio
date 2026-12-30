import { allSkills, chapters, levels, type Chapter, type Station } from '../../content';
import { profile } from '../../content/profile';
import { FAMILIES, SKILLS, type FamilyId } from '../../content/skills';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { Barbell } from '../parts/Barbell';
import { Flag } from '../parts/Flag';
import { LangLink } from '../parts/LangLink';
import { Link } from '../parts/Link';
import { Phone } from '../parts/Phone';
import { PlateDisc, SkillList } from '../parts/Plate';
import '../../styles/cv.css';

const KINDS = [
  { kind: 'work', title: ui.kindWork },
  { kind: 'education', title: ui.kindEducation },
  { kind: 'skills', title: ui.kindSkills },
] as const;

function StationEntry({ station }: { station: Station }) {
  const tr = useCopy();
  const { name, org, role, place, period, summary, wins, details, stack, links } = station;
  const facts = [role, place, period].filter((fact) => fact !== undefined);
  return (
    <article className="cv-station">
      <h4>{tr(name)}</h4>
      {org && <p className="cv-org">{tr(org)}</p>}
      {facts.length > 0 && (
        <ul className="cv-facts">
          {facts.map((fact) => (
            <li key={tr(fact)}>{tr(fact)}</li>
          ))}
        </ul>
      )}
      <p className="cv-summary">{tr(summary)}</p>
      {wins && (
        <ul className="wins">
          {wins.map((win) => (
            <li key={tr(win)}>{tr(win)}</li>
          ))}
        </ul>
      )}
      <ul className="cv-details">
        {details.map((detail) => (
          <li key={tr(detail)}>{tr(detail)}</li>
        ))}
      </ul>
      {stack && <SkillList skills={stack} label={tr(ui.usedHere)} />}
      {links && (
        <p className="cv-links">
          {links.map(({ href, label }) => (
            <a key={href} href={href}>
              {tr(label)}
            </a>
          ))}
        </p>
      )}
    </article>
  );
}

function ChapterEntry({ chapter }: { chapter: Chapter }) {
  const tr = useCopy();
  return (
    <section className="cv-chapter" id={chapter.id}>
      <header>
        <h3>{tr(chapter.name)}</h3>
        <p className="cv-role">{tr(chapter.role)}</p>
        <p className="cv-period">{tr(chapter.period)}</p>
        <p className="cv-summary">{tr(chapter.summary)}</p>
        {levels.some(({ id }) => id === chapter.id) && (
          <Link to={{ view: 'play', chapter: chapter.id }} className="screen-only">
            {tr(ui.playChapter)}
          </Link>
        )}
      </header>
      <div className="cv-stations">
        {chapter.stations.map((station) => (
          <StationEntry key={station.id} station={station} />
        ))}
      </div>
    </section>
  );
}

function Toolbox() {
  const tr = useCopy();
  const skills = allSkills(chapters);
  return (
    <section className="cv-toolbox">
      <h2>{tr(ui.toolbox)}</h2>
      <Barbell skills={skills} />
      <p>{tr(ui.toolboxNote)}</p>
      <dl>
        {(Object.keys(FAMILIES) as FamilyId[]).map((family) => (
          <div key={family}>
            <dt>
              <PlateDisc family={family}>{FAMILIES[family].kg}</PlateDisc>
              {tr(FAMILIES[family].name)}
            </dt>
            <dd>
              {skills
                .filter((id) => SKILLS[id].family === family)
                .map((id) => tr(SKILLS[id].name))
                .join(', ')}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Cv({ fromGame }: { fromGame: boolean }) {
  const tr = useCopy();
  const shown = KINDS.map(({ kind, title }) => ({ kind, title, list: chapters.filter((chapter) => chapter.kind === kind) }));
  return (
    <div className="cv">
      <nav className="cv-bar screen-only" aria-label={tr(ui.cv)}>
        {fromGame ? (
          <button type="button" className="button button-main" onClick={() => history.back()}>
            {tr(ui.backToGame)}
          </button>
        ) : (
          <Link to={{ view: 'home' }} className="button">
            {tr(ui.home)}
          </Link>
        )}
        <button type="button" className="button cv-print" onClick={() => window.print()}>
          {tr(ui.print)}
        </button>
        <LangLink route={{ view: 'cv' }} className="button" />
      </nav>
      <main className="cv-sheet">
        <header className="cv-head">
          <h1>
            {profile.name} <Flag />
          </h1>
          <p className="cv-title">{tr(profile.title)}</p>
          <p className="cv-intro">{tr(profile.summary)}</p>
          <address>
            <span>{tr(profile.location)}</span>
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
            {[profile.linkedin, profile.github].map((href, index) => (
              <a key={href} href={href}>
                <span className="screen-only">{['LinkedIn', 'GitHub'][index]}</span>
                <span className="print-only">{href.replace(/^https:\/\/(www\.)?|\/$/g, '')}</span>
              </a>
            ))}
            <Phone className="link screen-only" />
          </address>
        </header>
        <Toolbox />
        {shown.map(({ kind, title, list }) =>
          list.length ? (
            <section key={kind} className="cv-kind">
              <h2>{tr(title)}</h2>
              {list.map((chapter) => (
                <ChapterEntry key={chapter.id} chapter={chapter} />
              ))}
            </section>
          ) : null,
        )}
        <section className="cv-languages">
          <h2>{tr(ui.languages)}</h2>
          <ul>
            {profile.languages.map(({ name, level }) => (
              <li key={tr(name)}>
                <strong>{tr(name)}</strong>: {tr(level)}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}

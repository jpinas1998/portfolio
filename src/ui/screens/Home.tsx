import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Attract } from '../../game/attract';
import { chapters, QUICK } from '../../content';
import { profile } from '../../content/profile';
import { hasProgress } from '../../game/save-key';
import { useCopy, useLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { reducedMotion } from '../motion';
import { useNavigate } from '../nav';
import { Flag } from '../parts/Flag';
import { LangLink } from '../parts/LangLink';
import { Link } from '../parts/Link';
import { TerminalPanel } from '../terminal/TerminalPanel';
import { usePanel } from '../use-panel';
import '../../styles/home.css';

const neverChanges = () => () => undefined;
/** The most recent job is the first one. */
const employer = chapters.find(({ kind }) => kind === 'work') ?? chapters[0];

/** On a wide screen the text is on the left and the character trains on the right. */
const WIDE = '(min-width: 760px) and (orientation: landscape)';

function LiveScene() {
  const lang = useLang();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let scene: Attract | null = null;
    let gone = false;
    const onVisibility = () => (document.hidden ? scene?.stop() : scene?.start());
    // The page is already readable with the still image: the game can take its time to arrive.
    const load = async () => {
      const { Attract } = await import('../../game/attract');
      if (gone || !canvas.current) return;
      scene = new Attract(canvas.current, {
        lang,
        calm: reducedMotion(),
        focus: () => (window.matchMedia(WIDE).matches ? 0.72 : 0.5),
      });
      onVisibility();
      setLive(true);
    };
    void load();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', onVisibility);
      scene?.dispose();
    };
  }, [lang]);

  return (
    <div className="home-scene" aria-hidden="true">
      <img src="/scene.png" alt="" fetchPriority="high" />
      <canvas ref={canvas} data-live={live} />
    </div>
  );
}

export function Home() {
  const tr = useCopy();
  const lang = useLang();
  const navigate = useNavigate();
  const { panel, open, close } = usePanel<'terminal'>();
  const started = useSyncExternalStore(neverChanges, hasProgress, () => false);

  useEffect(() => {
    if (panel) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '`' && event.key !== 'º') return;
      event.preventDefault();
      open('terminal');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panel, open]);

  return (
    <main className="home">
      <LiveScene />
      <div className="home-board board">
        <h1>
          {profile.name} <Flag />
        </h1>
        <p className="home-title">
          {tr(profile.title)}
          <span>
            {tr(profile.location)}. {tr(ui.now)} {tr(employer.name)}.
          </span>
        </p>
        <p className="home-pitch">{tr(ui.pitch)}</p>
        <p className="actions">
          <Link to={{ view: 'play' }} className="button button-main">
            {tr(started ? ui.resume : ui.play)}
          </Link>
          <Link to={{ view: 'play', chapter: QUICK }} className="button">
            {tr(ui.playQuick)}
          </Link>
          <Link to={{ view: 'cv' }} className="button">
            {tr(ui.readCv)}
          </Link>
        </p>
        <p className="home-links">
          <a href={`mailto:${profile.email}`}>{tr(ui.email)}</a>
          <a href={profile.linkedin}>LinkedIn</a>
          <a href={profile.github}>GitHub</a>
          <button type="button" className="link" onClick={() => open('terminal')}>
            {tr(ui.terminal)}
          </button>
          <LangLink route={{ view: 'home' }} />
        </p>
      </div>
      {panel && (
        <TerminalPanel
          onClose={() => close()}
          onCv={() => close(() => navigate({ lang, view: 'cv' }))}
          onPlay={(chapter) => close(() => navigate({ lang, view: 'play', chapter }))}
        />
      )}
    </main>
  );
}

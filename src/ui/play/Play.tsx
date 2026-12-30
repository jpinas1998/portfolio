import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { bringTheme, bringThemes } from '../../art/themes';
import { levelIndex, levels, QUICK, quickLevels } from '../../content';
import { Game } from '../../game/game';
import { browserStorage, SaveFile } from '../../game/save';
import { ACHIEVEMENT_IDS } from '../../game/score';
import { useCopy, useLang } from '../../i18n/lang';
import type { Lang } from '../../i18n/text';
import { ui } from '../../i18n/ui';
import { reducedMotion } from '../motion';
import { useNavigate } from '../nav';
import { usePanel, type PanelControl } from '../use-panel';
import { Card } from './Card';
import { Hud } from './Hud';
import { HudButton } from './HudButton';
import { Order } from './Order';
import { Pad } from './Pad';
import type { OpenPanel } from './Panels';
import { Announcement, Sign } from './Sign';
import { Toasts } from './Toasts';
// Last, because its rules for each screen adjust those of the parts.
import '../../styles/play.css';

/** Milliseconds that the game waits for the drawings of its first place. */
const PATIENCE = 800;
const panels = () => import('./Panels');
const Panels = lazy(panels);

interface PlayProps {
  chapter?: string;
  /** Only the highlights, and always in the same address. */
  quick: boolean;
  /** The CV is on top: the game waits where it was. */
  covered: boolean;
}

export default function Play({ chapter, quick, covered }: PlayProps) {
  const lang = useLang();
  const [game, setGame] = useState<Game | null>(null);
  const { panel, open, close } = usePanel<OpenPanel>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const navigate = useNavigate();
  /** What the callbacks of the game need to know when they are called. */
  const latest = useRef({ lang, navigate, panel, covered });
  useEffect(() => {
    latest.current = { lang, navigate, panel, covered };
  });

  const first = useRef(chapter);
  useEffect(() => {
    const save = new SaveFile(browserStorage(), ACHIEVEMENT_IDS, quick);
    const address = (id: string) => {
      if (!quick) latest.current.navigate({ lang: latest.current.lang, view: 'play', chapter: id }, { replace: true });
    };
    const course = quick ? quickLevels : levels;
    const level = levelIndex((!quick && first.current) || save.race.chapter, course);
    let created: Game | null = null;
    let gone = false;
    const begin = () => {
      if (gone) return;
      created = new Game(canvas.current as HTMLCanvasElement, {
        save,
        quick,
        level,
        lang: latest.current.lang,
        calm: reducedMotion(),
        onChapter: address,
        onFinish: () => open({ kind: 'finish' }),
        onAway: () => {
          if (!latest.current.panel) open({ kind: 'pause' });
        },
      });
      // Somebody went back to the CV while it was coming: the page is not the game's any more.
      if (!latest.current.covered) {
        address(created.course.stop.chapter.id);
        if (created.course.over) open({ kind: 'finish' });
      }
      // Only for the browser tests, also after going to another address.
      if ('backendWod' in window || new URLSearchParams(location.search).has('debug')) void import('../debug').then(({ exposeDebug }) => created && exposeDebug(created));
      setGame(created);
    };
    // Somebody who comes back may be anywhere. If its place takes long, the box stands in for it.
    const place = Object.keys(save.race.stops).length ? bringThemes() : bringTheme(course[level].theme);
    const enough = new Promise((resolve) => setTimeout(resolve, PATIENCE));
    void Promise.race([place, enough]).catch(() => undefined).then(begin);
    // Ready before anybody asks for them. If it fails, it is tried again when one is opened.
    panels().catch(() => undefined);
    void bringThemes();
    return () => {
      gone = true;
      created?.dispose();
      setGame(null);
    };
  }, [open, quick]);

  useEffect(() => game?.setLang(lang), [game, lang]);
  useEffect(() => game?.setPause('covered', covered), [game, covered]);
  useEffect(() => {
    game?.setPause('panel', panel !== null && panel.kind !== 'pause');
    game?.setPause('menu', panel?.kind === 'pause');
  }, [game, panel]);

  // The address may ask for another chapter: from the CV, or with "back".
  const asked = useRef(chapter);
  useEffect(() => {
    if (!game || covered || !chapter || chapter === asked.current || chapter === QUICK) return;
    asked.current = chapter;
    const level = levelIndex(chapter);
    if (level !== game.course.stop.level) game.visit(level);
  }, [game, covered, chapter]);

  useEffect(() => {
    if (!game || covered || (panel && panel.kind !== 'pause')) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (panel) {
        if (event.code === 'KeyP') close();
        return;
      }
      if (event.key === 'Escape' || event.code === 'KeyP') open({ kind: 'pause' });
      else if (event.code === 'KeyM') game.setSound({ muted: !game.store.get().sound.muted });
      else if (event.key === '`' || event.key === 'º') open({ kind: 'terminal' });
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game, panel, covered, open, close]);

  return (
    <main
      className="play"
      hidden={covered}
      onClickCapture={({ target }) => {
        if (target instanceof Element && target.closest('button:not(.pad-button), a')) game?.play('click');
      }}
    >
      <canvas ref={canvas} className="play-scene" />
      {game && <Overlay game={game} lang={lang} panel={panel} open={open} close={close} covered={covered} />}
    </main>
  );
}

interface OverlayProps extends PanelControl<OpenPanel> {
  game: Game;
  lang: Lang;
  covered: boolean;
}

function Overlay({ game, lang, panel, covered, open, close }: OverlayProps) {
  const tr = useCopy();
  const navigate = useNavigate();
  const state = useSyncExternalStore(game.store.subscribe, game.store.get);
  const chapter = game.levels[state.level];
  const toCv = () => close(() => navigate({ lang, view: 'cv' }, { fromGame: true }));
  /** Somebody asks for a course, or for a chapter of the whole one. */
  const toPlay = (id: string) =>
    close(() => {
      if (id === QUICK ? !game.quick : game.quick) navigate({ lang, view: 'play', chapter: id });
      else if (!game.quick) game.choose(levelIndex(id));
      else if (game.course.over) game.restart();
    });
  const stop = game.course.stops[state.stop];
  const reading = state.phase !== 'run' && state.phase !== 'train';

  return (
    <>
      <div className="play-ui">
        <h1 className="visually-hidden">{tr(chapter.name)}</h1>
        <Hud game={game} state={state} chapter={chapter} onCv={toCv} onPause={() => open({ kind: 'pause' })} />
        <Order stop={stop} state={state} />
        {reading ? (
          <Card
            key={state.stop}
            state={state}
            chapter={chapter}
            stop={stop}
            onNext={() => game.goOn()}
            onResult={() => open({ kind: 'finish' })}
            onRestart={() => game.restart()}
          />
        ) : (
          <Sign state={state} chapter={chapter} stop={stop} />
        )}
        {(!state.still || reading) && <Announcement stop={stop} state={state} whole={reading} />}
        {state.canSkip && (
          <HudButton className="skip" onClick={() => game.skip()}>
            {tr(ui.skip)}
          </HudButton>
        )}
        <Pad input={game.input} stop={stop} state={state} />
        <Toasts toasts={state.toasts} />
      </div>
      {!covered && panel && (
        <Suspense>
          <Panels
            game={game}
            state={state}
            panel={panel}
            open={open}
            close={close}
            onCv={toCv}
            onHome={() => close(() => navigate({ lang, view: 'home' }))}
            onPlay={toPlay}
          />
        </Suspense>
      )}
    </>
  );
}

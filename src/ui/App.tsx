import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { QUICK } from '../content';
import { LangContext } from '../i18n/lang';
import { say } from '../i18n/text';
import { ui } from '../i18n/ui';
import { panelIsOpen, runAfterClose } from './history';
import { NavContext, type Navigate } from './nav';
import { pageTitle } from './page-title';
import { Safety } from './parts/Safety';
import { parseRoute, routePath, type Route } from './router';
import { Cv } from './screens/Cv';
import { Home } from './screens/Home';
import { Missing } from './screens/Missing';

const Play = lazy(() => import('./play/Play'));

type Course = 'whole' | 'quick';
const courseOf = ({ chapter }: Route): Course => (chapter === QUICK ? 'quick' : 'whole');

export function App({ path }: { path: string }) {
  const [route, setRoute] = useState(() => parseRoute(path));
  // The CV opens on top of the game, which waits as it was. Going home ends it.
  const [playing, setPlaying] = useState(route.view === 'play' ? courseOf(route) : null);

  const show = useCallback((next: Route) => {
    setRoute(next);
    if (next.view === 'play') setPlaying(courseOf(next));
    if (next.view === 'home' || next.view === 'missing') setPlaying(null);
  }, []);

  const navigate = useCallback<Navigate>(
    (next, { replace = false, fromGame = false } = {}) => {
      const target = routePath(next);
      // Replacing keeps the query, and the step of an open panel: changing the language does not close it.
      if (replace) history.replaceState(history.state, '', target + location.search);
      else {
        history.pushState({ fromGame }, '', target);
        window.scrollTo(0, 0);
      }
      show(next);
    },
    [show],
  );

  useEffect(() => {
    const onPop = () => {
      const next = { ...parseRoute(location.pathname), lang: route.lang };
      // Changing the language takes no step, so going back never undoes it, whatever that address said.
      if (next.view !== 'missing') history.replaceState(history.state, '', routePath(next) + location.search);
      show(next);
      if (!panelIsOpen()) runAfterClose();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [show, route.lang]);

  useEffect(() => {
    document.documentElement.lang = route.lang;
    document.title = pageTitle(route);
  }, [route]);

  return (
    <LangContext value={route.lang}>
      <NavContext value={navigate}>
        {route.view === 'home' && <Home />}
        {route.view === 'cv' && <Cv fromGame={playing !== null && Boolean((history.state as { fromGame?: boolean } | null)?.fromGame)} />}
        {route.view === 'missing' && <Missing />}
        {playing && (
          <Safety fallback={route.view === 'play' && <Missing title={ui.crashed} help={ui.crashedHelp} />}>
            <Suspense fallback={<p className="loading">{say(ui.loading, route.lang)}</p>}>
              <Play key={playing} quick={playing === 'quick'} covered={route.view !== 'play'} chapter={route.chapter} />
            </Suspense>
          </Safety>
        )}
      </NavContext>
    </LangContext>
  );
}

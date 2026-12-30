import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import '@fontsource-variable/pixelify-sans';
import '@fontsource-variable/atkinson-hyperlegible-next';
import './styles/base.css';
import { App } from './ui/App';
import { routePath, parseRoute } from './ui/router';

const root = document.getElementById('root') as HTMLElement;
const route = parseRoute(location.pathname);

if (route.view === 'play' && !history.state) {
  // Straight into a chapter from a link: "back" leads to the home page, not out of the site.
  const { href } = location;
  history.replaceState({}, '', routePath({ lang: route.lang, view: 'home' }));
  history.pushState({}, '', href);
}

// A reload keeps the step of a panel that is no longer open: it is undone, or the first "back" would do nothing.
if ((history.state as { panel?: boolean } | null)?.panel) history.back();

const app = (
  <StrictMode>
    <App path={location.pathname} />
  </StrictMode>
);

// The game is served with the HTML of the home page, and any wrong address with the same one in English.
if (root.firstElementChild && (route.view === 'home' || route.view === 'cv')) hydrateRoot(root, app);
else {
  root.replaceChildren();
  createRoot(root).render(app);
}

if (import.meta.env.PROD) {
  // They measure the visit; they must not delay it.
  window.addEventListener('load', () => void import('./analytics').then(({ startAnalytics }) => startAnalytics()));
}

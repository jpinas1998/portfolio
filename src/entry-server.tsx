import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { SITE_URL } from './content/profile';
import { levels } from './content';
import { App } from './ui/App';
import { renderHead } from './ui/head';
import { parseRoute } from './ui/router';

export { SITE_URL };

/** Pages that are written as HTML when building. */
export const pages = ['/', '/cv', '/es', '/es/cv'];
export const chapterIds = levels.map(({ id }) => id);

export const render = (path: string): { lang: string; head: string; body: string } => {
  const route = parseRoute(path);
  return {
    lang: route.lang,
    head: renderHead(route),
    body: renderToString(
      <StrictMode>
        <App path={path} />
      </StrictMode>,
    ),
  };
};

import type { Lang } from '../i18n/text';

export type View = 'home' | 'cv' | 'play' | 'missing';

export interface Route {
  lang: Lang;
  view: View;
  chapter?: string;
}

export function parseRoute(pathname: string): Route {
  const parts = pathname.split('/').filter(Boolean);
  const lang: Lang = parts[0] === 'es' ? 'es' : 'en';
  if (lang === 'es') parts.shift();
  const [view, chapter, ...rest] = parts;
  if (!view) return { lang, view: 'home' };
  if (view === 'cv' && !chapter) return { lang, view: 'cv' };
  if (view === 'play' && !rest.length) return { lang, view: 'play', chapter };
  return { lang, view: 'missing' };
}

export function routePath({ lang, view, chapter }: Route): string {
  const base = lang === 'es' ? '/es' : '';
  if (view === 'home' || view === 'missing') return base || '/';
  return `${base}/${view}${view === 'play' && chapter ? `/${chapter}` : ''}`;
}

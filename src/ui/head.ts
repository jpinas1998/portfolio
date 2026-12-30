import { SITE_URL, profile } from '../content/profile';
import { allSkills, chapters } from '../content';
import { SKILLS } from '../content/skills';
import { LANGS, say, t } from '../i18n/text';
import { pageTitle } from './page-title';
import { routePath, type Route } from './router';

const escape = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const imageAlt = t(
  'Pixel art of Joaquín lifting a barbell in a CrossFit box',
  'Dibujo en píxeles de Joaquín levantando una barra en un box de CrossFit',
);

/** What search engines and link previews read. The phone number never goes here. */
export function renderHead(route: Route): string {
  const { lang, view } = route;
  const title = pageTitle(route);
  if (view === 'missing') return `<title>${escape(title)}</title>\n    <meta name="robots" content="noindex" />`;

  const description = say(profile.summary, lang);
  const url = SITE_URL + routePath(route);
  const image = `${SITE_URL}/og.png`;
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    jobTitle: say(profile.title, lang),
    description,
    url: SITE_URL,
    image,
    email: `mailto:${profile.email}`,
    address: { '@type': 'PostalAddress', addressLocality: 'A Coruña', addressCountry: 'ES' },
    sameAs: [profile.linkedin, profile.github],
    knowsLanguage: ['es', 'en'],
    knowsAbout: allSkills(chapters).map((id) => say(SKILLS[id].name, lang)),
  };
  const meta = (key: 'name' | 'property', name: string, content: string) =>
    `<meta ${key}="${name}" content="${escape(content)}" />`;

  return [
    `<title>${escape(title)}</title>`,
    meta('name', 'description', description),
    `<link rel="canonical" href="${url}" />`,
    ...LANGS.map((other) => `<link rel="alternate" hreflang="${other}" href="${SITE_URL + routePath({ ...route, lang: other })}" />`),
    meta('property', 'og:type', 'profile'),
    meta('property', 'og:site_name', 'Backend WOD'),
    meta('property', 'og:locale', lang === 'es' ? 'es_ES' : 'en_US'),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', image),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', say(imageAlt, lang)),
    meta('name', 'twitter:card', 'summary_large_image'),
    `<script type="application/ld+json">${JSON.stringify(person).replaceAll('<', '\\u003c')}</script>`,
  ].join('\n    ');
}

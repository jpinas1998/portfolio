import { chapters, QUICK } from '../content';
import { profile } from '../content/profile';
import { say } from '../i18n/text';
import { ui } from '../i18n/ui';
import type { Route } from './router';

export function pageTitle({ lang, view, chapter }: Route): string {
  const { name, title } = profile;
  if (view === 'cv') return `${name} · ${say(ui.cvTitle, lang)}`;
  if (view === 'missing') return `404 · ${name}`;
  if (view === 'play' && chapter === QUICK) return `${say(ui.playQuick, lang)} · ${name}`;
  const current = view === 'play' && chapters.find(({ id }) => id === chapter);
  return current ? `${say(current.name, lang)} · ${name}` : `${name} · ${say(title, lang)}`;
}

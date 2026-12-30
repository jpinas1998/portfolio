import { rememberLang, useCopy, useLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import type { Route } from '../router';
import { Link } from './Link';

/** The same page in the other language. */
export function LangLink({ route, className }: { route: Omit<Route, 'lang'>; className?: string }) {
  const tr = useCopy();
  const other = useLang() === 'es' ? 'en' : 'es';
  return (
    <Link to={{ ...route, lang: other }} replace lang={other} hrefLang={other} className={className} onClick={() => rememberLang(other)}>
      {tr(ui.otherLanguage)}
    </Link>
  );
}

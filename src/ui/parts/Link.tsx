import type { ComponentProps, MouseEvent } from 'react';
import { useLang } from '../../i18n/lang';
import { useNavigate } from '../nav';
import { routePath, type Route } from '../router';

type LinkProps = Omit<ComponentProps<'a'>, 'href'> & { to: Omit<Route, 'lang'> & { lang?: Route['lang'] }; replace?: boolean };

/** A real link that does not reload the page. Opening it in another tab works as always. */
export function Link({ to, replace, onClick, ...rest }: LinkProps) {
  const lang = useLang();
  const navigate = useNavigate();
  const route: Route = { lang, ...to };
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(route, { replace });
  };
  return <a href={routePath(route)} onClick={follow} {...rest} />;
}

import { useCopy } from '../../i18n/lang';
import type { Copy } from '../../i18n/text';
import { ui } from '../../i18n/ui';
import { Link } from '../parts/Link';

/** A dead end, always with a way out: the address does not exist or the game could not start. */
export function Missing({ title = ui.notFound, help = ui.notFoundHelp }: { title?: Copy; help?: Copy }) {
  const tr = useCopy();
  return (
    <main className="missing">
      <div className="board">
        <h1>{tr(title)}</h1>
        <p>{tr(help)}</p>
        <p className="actions">
          <Link to={{ view: 'home' }} className="button button-main">
            {tr(ui.home)}
          </Link>
          <Link to={{ view: 'cv' }} className="button">
            {tr(ui.readCv)}
          </Link>
        </p>
      </div>
    </main>
  );
}

import { lazy, Suspense } from 'react';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { Panel } from '../parts/Panel';
import type { TerminalProps } from './Terminal';
import '../../styles/terminal.css';

const Terminal = lazy(() => import('./Terminal'));

/** Opens at once; what is inside arrives a moment later. */
export function TerminalPanel(props: TerminalProps) {
  const tr = useCopy();
  return (
    <Panel title={tr(ui.terminal)} onClose={props.onClose} className="terminal">
      <Suspense>
        <Terminal {...props} />
      </Suspense>
    </Panel>
  );
}

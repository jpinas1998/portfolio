import { useCallback, useEffect, useRef, useState } from 'react';
import { closePanelStep, openPanelStep, panelIsOpen } from './history';

export interface PanelControl<T> {
  panel: T | null;
  open(next: T): void;
  /** `then` waits until the step in the history is undone. */
  close(then?: () => void): void;
}

/** One panel at a time, with its step in the history: "back" closes it. */
export function usePanel<T>(): PanelControl<T> {
  const [panel, setPanel] = useState<T | null>(null);
  const shown = useRef(false);
  useEffect(() => {
    shown.current = panel !== null;
  }, [panel]);

  useEffect(() => {
    const onPop = () => {
      if (!panelIsOpen()) setPanel(null);
      // "Forward" to a panel that is no longer there.
      else if (!shown.current) history.back();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const open = useCallback((next: T) => {
    openPanelStep();
    setPanel(next);
  }, []);
  const close = useCallback((then?: () => void) => {
    if (!panelIsOpen()) setPanel(null);
    closePanelStep(then);
  }, []);
  return { panel, open, close };
}

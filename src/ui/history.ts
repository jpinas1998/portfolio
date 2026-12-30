/**
 * Panels take a step in the browser history, so "back" closes them instead of leaving the page.
 * `history.back()` answers later, with `popstate`: whatever has to happen afterwards waits here.
 */
let afterClose: (() => void) | null = null;

const hasPanel = (): boolean => Boolean((history.state as { panel?: boolean } | null)?.panel);

export function openPanelStep(): void {
  if (!hasPanel()) history.pushState({ panel: true }, '');
}

export function closePanelStep(then?: () => void): void {
  if (!hasPanel()) {
    then?.();
    return;
  }
  afterClose = then ?? null;
  history.back();
}

/** To be called on every `popstate`. */
export function runAfterClose(): void {
  const pending = afterClose;
  afterClose = null;
  pending?.();
}

export const panelIsOpen = hasPanel;

import { createContext, useContext } from 'react';
import { say, type Copy, type Lang } from './text';

/** `index.html` reads the same key before anything is drawn. */
const STORAGE_KEY = 'backend-wod-language';

export const LangContext = createContext<Lang>('en');

export const useLang = (): Lang => useContext(LangContext);

/** `const tr = useCopy(); tr(ui.play)` */
export function useCopy(): (copy: Copy) => string {
  const lang = useLang();
  return (copy) => say(copy, lang);
}

export function rememberLang(lang: Lang): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Private browsing: the address still carries the language.
  }
}

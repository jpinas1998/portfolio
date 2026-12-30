import { gym } from './gym';
import type { Theme } from './kit';

/** Every place a chapter can choose, but the first one, which comes with the game. A new one is a file next to these and a line here. */
const later = {
  solar: () => import('./solar').then(({ solar }) => solar),
  depot: () => import('./depot').then(({ depot }) => depot),
  forest: () => import('./forest').then(({ forest }) => forest),
  havana: () => import('./havana').then(({ havana }) => havana),
  rooftop: () => import('./rooftop').then(({ rooftop }) => rooftop),
} as const satisfies Record<string, () => Promise<Theme>>;

export type ThemeId = 'gym' | keyof typeof later;
export type { Theme } from './kit';

const themes = new Map<ThemeId, Theme>([['gym', gym]]);

/** Undefined until its file arrives. */
export const themeOf = (id: ThemeId = 'gym'): Theme | undefined => themes.get(id);
/** Where there is always somewhere to be. */
export const HOME_THEME: Theme = gym;

export async function bringTheme(id: ThemeId = 'gym'): Promise<void> {
  if (id !== 'gym' && !themes.has(id)) themes.set(id, await later[id]());
}

/** They come while the game is being played. If one fails, the box stands in for it. */
export const bringThemes = async (): Promise<void> => void (await Promise.allSettled((Object.keys(later) as (keyof typeof later)[]).map(bringTheme)));

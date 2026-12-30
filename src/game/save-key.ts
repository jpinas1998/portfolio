export const SAVE_KEY = 'backend-wod-save';

/** Whether the whole circuit is under way. Apart from the rest of the saved progress: the home page asks this before the game is downloaded. */
export function hasProgress(): boolean {
  try {
    const { stops = {} } = JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}') as { stops?: Record<string, { result: unknown }> };
    return Object.values(stops).some(({ result }) => result);
  } catch {
    return false;
  }
}

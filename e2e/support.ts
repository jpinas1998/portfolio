import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { pilot, type Goal } from './pilot';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

type Key = 'act' | 'jump' | 'left' | 'right' | 'down';

type Cue =
  | { kind: 'track'; position: number; from: number; to: number; hits: number }
  | { kind: 'fill'; level: number; from: number; to: number }
  | { kind: 'turns'; keys: Key[]; next: number }
  | { kind: 'moves'; moves: Key[]; entered: number; hidden: boolean }
  | { kind: 'balance'; value: number }
  | { kind: 'choose'; answer: 0 | 1 }
  | { kind: 'stroke'; level: number };

/** What `src/ui/debug.ts` publishes with `?debug`. */
export interface Snapshot {
  chapter: string;
  stop: number;
  stops: { key: string; exercise: string }[];
  results: ('done' | 'scaled' | null)[];
  phase: 'run' | 'train' | 'read' | 'leave' | 'over';
  exercise: string;
  cue: Cue | null;
  gauge: Box | null;
  done: number;
  total: number;
  canSkip: boolean;
  /** Somebody shows the movement until the player starts, with these keys. */
  waiting: boolean;
  demo: Key[] | null;
  celebrating: boolean;
  /** The chapter that can already be seen behind the arch. */
  coming: string | null;
  /** Bugs still on their way. */
  swarm: number;
  /** Position of the round in its workout. */
  round: number;
  boss: { left: number; total: number; screen: Box } | null;
  /** Where the best time was at this moment of the clock. */
  ghost: { x: number; reps: number } | null;
  /** Seconds behind the best time. */
  gap: number | null;
  quick: boolean;
  enemies: { kind: string; x: number }[];
  spot: { x: number; from: number };
  seconds: number;
  time: number;
  kg: number;
  player: { x: number; y: number; vx: number; facing: number; grounded: boolean; screen: Box };
  camera: { x: number; shakeX: number };
  particles: number;
  audio: { created: boolean; state: string; scheduled: number; peak: number; song: string | null; muted: boolean };
}

export const SIZES = [
  { width: 1440, height: 900, touch: false },
  { width: 1280, height: 640, touch: false },
  { width: 844, height: 390, touch: true },
  { width: 568, height: 320, touch: true },
  { width: 390, height: 844, touch: true },
  { width: 320, height: 568, touch: true },
] as const;

export const snapshot = (page: Page): Promise<Snapshot> =>
  page.evaluate(() => (window as unknown as { backendWod: { state(): Snapshot } }).backendWod.state());

export async function play(page: Page, path = '/play/warm-up'): Promise<void> {
  await page.goto(`${path}?debug`);
  await page.waitForFunction(() => 'backendWod' in window, undefined, { timeout: 10_000 });
  await expect(page.locator('.hud-clock')).toBeVisible();
}

const steer = (page: Page, goal: Goal): Promise<Snapshot> => page.evaluate(pilot, goal);

/** Runs to the next stop, jumping over whatever is in the way. */
export const arrive = (page: Page): Promise<Snapshot> => steer(page, { phases: ['train', 'over'] });

/** Does what the gauge asks for, until there are so many repetitions or the text is whole. */
export const train = (page: Page, reps?: number): Promise<Snapshot> => steer(page, { phases: ['read', 'over'], reps });

/** One stop, with its text, and on to the next one. */
export const advance = (page: Page): Promise<Snapshot> => steer(page, { next: true });

export interface Trip {
  seconds: number;
  /** The longest step of the character on the screen in a sixtieth of a second, however busy the computer is. */
  jump: number;
  coming: string | null;
}

/** From the moment the character leaves a stop until it can run to the next one. */
export const trip = (page: Page): Promise<Trip> =>
  page.evaluate(
    () =>
      new Promise<Trip>((resolve) => {
        const game = (window as unknown as { backendWod: { state(): Snapshot } }).backendWod;
        const found: Trip = { seconds: 0, jump: 0, coming: null };
        let start = 0;
        let last = 0;
        let seen = 0;
        let read = false;
        const look = (now: number) => {
          const { phase, coming, player } = game.state();
          // With reduced motion it may be over before a frame is drawn.
          if (!start && phase === 'run' && read) return resolve(found);
          read ||= phase === 'read';
          if (phase === 'leave' && !start) start = now;
          else if (start) found.jump = Math.max(found.jump, Math.abs(player.screen.x - last) / Math.max(1, (now - seen) / 16.7));
          last = player.screen.x;
          seen = now;
          found.coming ??= coming;
          if (!start || phase === 'leave') return requestAnimationFrame(look);
          resolve({ ...found, seconds: (now - start) / 1000 });
        };
        requestAnimationFrame(look);
      }),
  );

/** What was saved before the page was first opened. */
export async function saveProgress(page: Page, data: Record<string, unknown>): Promise<void> {
  await page.addInitScript((save) => {
    if (sessionStorage.getItem('saved')) return;
    sessionStorage.setItem('saved', 'yes');
    localStorage.setItem('backend-wod-save', JSON.stringify(save));
  }, { version: 3, ...data });
}

/** The circuit as it is today, with every stop done but those. `read`: and read too. */
export async function saveAllBut(page: Page, left: (key: string, index: number, count: number) => boolean, { read = false } = {}): Promise<Snapshot['stops']> {
  await play(page);
  const { stops } = await snapshot(page);
  const run = { result: 'done', time: 4, reps: 20, noReps: 1 };
  const done = stops.map(({ key }) => key).filter((key, index) => !left(key, index, stops.length));
  const texts: Record<string, string[]> = {};
  if (read) for (const [chapter, station] of done.map((key) => key.split('/'))) (texts[chapter] ??= []).push(station);
  await saveProgress(page, { stops: Object.fromEntries(done.map((key) => [key, run])), read: texts });
  return stops;
}

/** What axe finds wrong in the page as it is now. */
export const problems = async (page: Page): Promise<string[]> =>
  (await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target).join(' ')}`);

/** Text under 14 px and, with fingers, buttons under 44 px. */
export const tooSmall = (page: Page, touch: boolean): Promise<string[]> =>
  page.evaluate((fingers) => {
    const problems: string[] = [];
    const root = document.querySelector('dialog[open]') ?? document.body;
    const visible = (item: Element) => item.checkVisibility({ visibilityProperty: true }) && !item.closest('.visually-hidden, [aria-hidden="true"], .barbell');
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const parent = walker.currentNode.parentElement;
      if (!parent || !walker.currentNode.textContent?.trim() || !visible(parent) || ['SCRIPT', 'STYLE'].includes(parent.tagName)) continue;
      const size = parseFloat(getComputedStyle(parent).fontSize);
      if (size < 14) problems.push(`${size}px: ${walker.currentNode.textContent.trim().slice(0, 30)}`);
    }
    if (!fingers) return problems;
    for (const button of root.querySelectorAll('button, a.button, .home-links a')) {
      if (!visible(button)) continue;
      const { width, height } = button.getBoundingClientRect();
      if (width < 43.5 || height < 43.5) problems.push(`${Math.round(width)}×${Math.round(height)}: ${button.textContent}`);
    }
    return problems;
  }, touch);

/** What sticks out of the sides of the open panel. */
export const tooWide = (page: Page): Promise<string[]> =>
  page.locator('dialog[open]').evaluate((dialog) => {
    const { left, right } = dialog.getBoundingClientRect();
    return [...dialog.querySelectorAll('*')]
      .filter((item) => item.checkVisibility() && !item.closest('.visually-hidden'))
      .filter((item) => item.getBoundingClientRect().right > right + 1 || item.getBoundingClientRect().left < left - 1)
      .map((item) => `${item.tagName} ${item.className} ${item.textContent?.slice(0, 20)}`);
  });

export const overlap = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;

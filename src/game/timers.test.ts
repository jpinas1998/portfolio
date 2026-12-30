import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Timers } from './timers';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('waits while it is held, and never happens once disposed', () => {
  const timers = new Timers();
  const happened: string[] = [];
  timers.later(100, () => happened.push('finish'));
  timers.hold(true);
  vi.advanceTimersByTime(500);
  expect(happened).toEqual([]);
  timers.hold(false);
  expect(happened).toEqual(['finish']);

  timers.later(100, () => happened.push('late'));
  timers.dispose();
  vi.advanceTimersByTime(500);
  expect(happened).toEqual(['finish']);
});

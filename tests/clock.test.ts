import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { follow } from '$lib/ui/machine/clock.js';

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('requestAnimationFrame', (fn: (now: number) => void) => setTimeout(() => fn(performance.now()), 16));
  vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('runs at full speed only while something moves, and stops with its last follower', () => {
  let moving = true;
  const needle = vi.fn((_seconds: number) => moving);
  const still = vi.fn((_seconds: number) => false);
  const stops = [follow(needle), follow(still)];
  vi.advanceTimersByTime(1000);
  expect(needle.mock.calls.length).toBeGreaterThan(55);

  moving = false;
  needle.mockClear();
  vi.advanceTimersByTime(1000);
  expect(needle.mock.calls.length).toBeLessThan(16);
  expect(needle.mock.calls.length).toBeGreaterThan(8);

  stops.forEach((stop) => stop());
  expect(vi.getTimerCount()).toBe(0);
});

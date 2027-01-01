import { describe, expect, it } from 'vitest';
import { FEEL, Spring, type Feel } from '$lib/rack/motion.js';
import { mean, needleFor, rms, vuMark } from '$lib/rack/level.js';

/** Positions over time after a part is sent from one place to another. */
function travel(spring: Spring, to: number, seconds = 2): number[] {
  spring.target = to;
  return Array.from({ length: Math.round(seconds * 60) }, () => {
    spring.step(1 / 60);
    return spring.position;
  });
}

describe('moving parts', () => {
  it.each(Object.entries(FEEL))('a %s settles where it was sent', (_, feel) => {
    const spring = new Spring(0, feel);
    travel(spring, 0.8, feel === FEEL.cable ? 5 : 2); // that one swings a while
    expect(spring.settled).toBe(true);
    expect(spring.position).toBeCloseTo(0.8, 2);
  });

  it('a needle swings past, then settles', () => {
    const path = travel(new Spring(0, FEEL.needle), 0.6);
    expect(Math.max(...path)).toBeGreaterThan(0.61);
    expect(Math.max(...path)).toBeLessThan(0.7);
  });

  /** How long it takes to get most of the way from one end to the other, in frames. */
  const arrives = (feel: Feel, from = -1) => travel(new Spring(from, feel), 1).findIndex((p) => p > 0.9);

  it.each(['bat', 'paddle', 'knife', 'guard', 'button'] as const)('a %s knocks against its stop and never goes through it', (part) => {
    const from = FEEL[part].stops.min;
    const path = travel(new Spring(from, FEEL[part]), 1);
    expect(Math.max(...path)).toBeLessThanOrEqual(1);
    const arrived = path.findIndex((p) => p > 0.9);
    const rebound = path[arrived] - Math.min(...path.slice(arrived));
    expect(rebound).toBeLessThan(0.35); // not rubber
  });

  it.each(['paddle', 'knife', 'guard'] as const)('a %s lands hard enough to see', (part) => {
    const path = travel(new Spring(FEEL[part].stops.min, FEEL[part]), 1);
    const arrived = path.findIndex((p) => p >= 0.97);
    expect(1 - Math.min(...path.slice(arrived))).toBeGreaterThan(0.03);
  });

  it('bigger switches are heavier', () => {
    expect(arrives(FEEL.paddle)).toBeGreaterThan(arrives(FEEL.bat));
    expect(arrives(FEEL.knife)).toBeGreaterThan(arrives(FEEL.paddle));
  });

  it('a selector drops into its setting at once, rings a little, and stays', () => {
    const path = travel(new Spring(0.2, FEEL.selector), 1);
    expect(path.findIndex((p) => p > 0.9)).toBeLessThan(5); // within a tenth of a second
    expect(Math.max(...path)).toBeGreaterThan(1.03);
    expect(Math.max(...path)).toBeLessThan(1.2);
    expect(path.slice(20).every((p) => Math.abs(p - 1) < 0.01)).toBe(true);
  });

  it('a selector drops, where a smooth knob follows', () => {
    expect(arrives(FEEL.selector, 0)).toBeLessThan(arrives(FEEL.knob, 0));
    expect(Math.max(...travel(new Spring(0, FEEL.knob), 1))).toBeLessThan(1.02);
  });

  it('a wheel clicks more lightly than a selector', () => {
    const past = (feel: Feel) => Math.max(...travel(new Spring(0, feel), 1));
    expect(past(FEEL.wheel)).toBeLessThan(past(FEEL.selector));
  });

  it('survives a long pause', () => {
    const spring = new Spring(0, FEEL.bat);
    spring.target = 1;
    spring.step(60);
    expect(Math.abs(spring.position)).toBeLessThanOrEqual(1);
  });
});

describe('the VU meter', () => {
  it('reads 0 VU for a -18 dBFS tone', () => {
    const level = 10 ** (-18 / 20);
    const tone = Float32Array.from({ length: 4800 }, (_, i) => level * Math.SQRT2 * Math.sin(i * 0.1309));
    expect(needleFor(rms(tone))).toBeCloseTo(vuMark(0), 2);
  });
  it('reads where a slow signal stands', () => expect(mean([0.2, 0.4])).toBeCloseTo(0.3));
  it('rests at silence', () => expect(needleFor(rms(new Float32Array(64)))).toBe(0));
});

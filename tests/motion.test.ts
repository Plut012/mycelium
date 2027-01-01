import { describe, expect, it } from 'vitest';
import { catchDetent, detents, detentsPassed, FEEL, Spring } from '$lib/rack/motion.js';
import { needleFor, rms, vuMark } from '$lib/rack/level.js';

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
    travel(spring, 0.8);
    expect(spring.settled).toBe(true);
    expect(spring.position).toBeCloseTo(0.8, 2);
  });

  it('a needle swings past, then settles', () => {
    const path = travel(new Spring(0, FEEL.needle), 0.6);
    expect(Math.max(...path)).toBeGreaterThan(0.61);
    expect(Math.max(...path)).toBeLessThan(0.7);
  });

  it('a lever knocks against its stop and never goes through it', () => {
    const path = travel(new Spring(-1, FEEL.lever), 1);
    expect(Math.max(...path)).toBeLessThanOrEqual(1);
    const arrived = path.findIndex((p) => p > 0.85);
    const rebound = path[arrived] - Math.min(...path.slice(arrived));
    expect(rebound).toBeGreaterThan(0.03); // enough to see
    expect(rebound).toBeLessThan(0.35); // not rubber
  });

  it('a lever is heavier than a switch', () => {
    const arrives = (feel: typeof FEEL.bat) =>
      travel(new Spring(-1, feel), 1).findIndex((p) => p > 0.9);
    expect(arrives(FEEL.lever)).toBeGreaterThan(arrives(FEEL.bat));
  });

  it('survives a long pause', () => {
    const spring = new Spring(0, FEEL.bat);
    spring.target = 1;
    spring.step(60);
    expect(Math.abs(spring.position)).toBeLessThanOrEqual(1);
  });
});

describe('detents', () => {
  const marks = detents(1, 20, 20);
  it('catch a value that is close, and leave the rest alone', () => {
    expect(catchDetent(5.1, marks, 0.2)).toBe(5);
    expect(catchDetent(5.5, marks, 0.2)).toBe(5.5);
  });
  it('are counted as they pass', () => {
    expect(detentsPassed(5, marks) - detentsPassed(4.9, marks)).toBe(1);
  });
});

describe('the VU meter', () => {
  it('reads 0 VU for a -18 dBFS tone', () => {
    const level = 10 ** (-18 / 20);
    const tone = Float32Array.from({ length: 4800 }, (_, i) => level * Math.SQRT2 * Math.sin(i * 0.1309));
    expect(needleFor(rms(tone))).toBeCloseTo(vuMark(0), 2);
  });
  it('rests at silence', () => expect(needleFor(rms(new Float32Array(64)))).toBe(0));
});

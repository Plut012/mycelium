import { describe, expect, it } from 'vitest';
import { FEEL, Spring } from '$lib/rack/motion.js';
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

describe('the VU meter', () => {
  it('reads 0 VU for a -18 dBFS tone', () => {
    const level = 10 ** (-18 / 20);
    const tone = Float32Array.from({ length: 4800 }, (_, i) => level * Math.SQRT2 * Math.sin(i * 0.1309));
    expect(needleFor(rms(tone))).toBeCloseTo(vuMark(0), 2);
  });
  it('reads where a slow signal stands', () => expect(mean([0.2, 0.4])).toBeCloseTo(0.3));
  it('rests at silence', () => expect(needleFor(rms(new Float32Array(64)))).toBe(0));
});

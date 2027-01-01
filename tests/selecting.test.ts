import { describe, expect, it } from 'vitest';
import { angleOfSetting, leaning, Notches, settingAt, settingPressed, sweepOf } from '$lib/rack/selecting.js';
import { Throw } from '$lib/rack/throwing.js';

describe('a knob that clunks', () => {
  /** Drag steadily from a setting and note where it is, and where its pointer is drawn. */
  const drag = (from: number, to: number) => {
    let now = from;
    return Array.from({ length: 101 }, (_, i) => {
      const at = from + ((to - from) * i) / 100;
      now = settingAt(at, now);
      return { at, now, drawn: leaning(at, now) };
    });
  };

  it('only ever is in a setting', () => {
    for (const { now } of drag(0, 4)) expect(Number.isInteger(now)).toBe(true);
    expect(drag(0, 4).at(-1)!.now).toBe(4);
    expect(drag(4, 0).at(-1)!.now).toBe(0);
  });

  it('resists past halfway, then drops', () => {
    expect(settingAt(1.55, 1)).toBe(1);
    expect(settingAt(1.65, 1)).toBe(2);
    expect(settingAt(0.45, 1)).toBe(1);
    expect(settingAt(0.35, 1)).toBe(0);
  });

  it('leans with the hand, and never near enough to look like the next', () => {
    for (const { now, drawn } of drag(0, 3)) expect(Math.abs(drawn - now)).toBeLessThan(0.25);
    expect(leaning(1.4, 1)).toBeGreaterThan(1.05);
  });

  it("doesn't flicker between two when a hand trembles there", () => {
    let now = 1;
    const seen = [1.7, 1.55, 1.6, 1.5, 1.58].map((at) => (now = settingAt(at, now)));
    expect(new Set(seen)).toEqual(new Set([2]));
  });

  it('keeps up with a hand that is faster than its settings', () => expect(settingAt(4.9, 1)).toBe(5));

  it('takes an easy drag, however many settings it has', () => {
    for (const count of [2, 3, 5, 7, 12]) {
      expect(sweepOf(count) / (count - 1)).toBeGreaterThanOrEqual(17);
      expect(sweepOf(count)).toBeLessThanOrEqual(200);
    }
  });

  it('goes to the setting whose name was pressed, at either end of it', () => {
    const count = 7;
    const prints = Array.from({ length: count }, (_, i) => {
      const a = (angleOfSetting(i, count) * Math.PI) / 180;
      return { x: 45 * Math.sin(a), y: -45 * Math.cos(a), side: Math.sign(Math.round(Math.sin(a) * 10)), wide: 80 };
    });
    prints.forEach(({ x, y, side }, i) => {
      for (const along of side ? [0, 40, 80] : [-30, 0, 30]) expect(settingPressed(x + (side || 1) * along, y + 4, prints)).toBe(i);
    });
  });

  it('prints them evenly around the top, and never one over another', () => {
    for (const count of [2, 5, 12]) {
      expect(angleOfSetting(0, count)).toBeCloseTo(-angleOfSetting(count - 1, count));
      expect(angleOfSetting(count - 1, count) - angleOfSetting(0, count)).toBeLessThanOrEqual(330);
    }
  });
});

describe('scrolling a setting', () => {
  it('goes one at a time with a mouse, up for more', () => {
    const notches = new Notches();
    expect([-120, -120, 120].map((d, i) => notches.add(d, 300 + i * 90))).toEqual([1, 1, -1]);
    expect(new Notches().add(-100, 300)).toBe(1);
  });
  it('adds up the small movements of a trackpad', () => {
    const notches = new Notches();
    const steps = Array.from({ length: 30 }, (_, i) => notches.add(-5, 300 + i * 10));
    expect(steps.reduce((a, b) => a + b)).toBe(3);
  });
  it('forgets what was left once the fingers rest', () => {
    const notches = new Notches();
    notches.add(-45, 1000);
    expect(notches.add(-10, 2000)).toBe(0);
  });
});

describe('throwing a switch', () => {
  it('a tap throws it', () => {
    const hand = new Throw();
    hand.start(1, 100, -1);
    expect(hand.move(1, 102, false, 50)).toBe(null);
    expect(hand.end(1)).toBe('tap');
  });
  it('follows the hand, then goes over past the middle', () => {
    const hand = new Throw();
    hand.start(1, 100, -1);
    expect(hand.move(1, 75, false, 50)).toBeCloseTo(-0.5);
    expect(hand.move(1, 45, false, 50)).toBe('over');
    expect(hand.move(1, 20, true, 50)).toBe(null); // it's out of the hand now
    expect(hand.end(1)).toBe(null);
  });
  it('works down as well as up', () => {
    const hand = new Throw();
    hand.start(1, 100, 1);
    expect(hand.move(1, 130, true, 50)).toBeCloseTo(0.4);
    expect(hand.move(1, 155, true, 50)).toBe('over');
  });
  it('falls back when it is let go too early', () => {
    const hand = new Throw();
    hand.start(1, 100, -1);
    hand.move(1, 70, false, 50);
    expect(hand.end(1)).toBe('back');
  });
  it('does nothing when the press is taken away, and ignores other fingers', () => {
    const hand = new Throw();
    hand.start(1, 100, -1);
    expect(hand.move(2, 0, false, 50)).toBe(null);
    expect(hand.end(2)).toBe(null);
    expect(hand.end(1, true)).toBe('back');
  });
});

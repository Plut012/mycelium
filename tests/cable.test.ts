import { describe, expect, it } from 'vitest';
import { cablePoints, crosses, distanceToCable, fallen, FALL, nearestCable, partAt, Slack, type Span } from '$lib/rack/cable.js';

const cableMiddle = (s: Span) => { const points = cablePoints(s); return points[points.length >> 1]; };
const span = { from: { x: 0, y: 0 }, to: { x: 100, y: 0 } };

describe('cable', () => {
  it('starts and ends at its ports and hangs between them', () => {
    const points = cablePoints(span);
    expect(points[0]).toEqual(span.from);
    expect(points.at(-1)).toEqual(span.to);
    expect(cableMiddle(span)).toEqual({ x: 50, y: 24 });
  });

  it('hangs lower the longer it is, up to a limit', () => {
    const sag = (length: number) => cableMiddle({ from: { x: 0, y: 0 }, to: { x: length, y: 0 } }).y;
    expect(sag(300)).toBeGreaterThan(sag(100));
    expect(sag(4000)).toBe(sag(2000));
    expect(sag(4000)).toBeLessThan(150);
  });

  it('lies over every peg on its way, pulled tighter between them', () => {
    const over = [{ x: 400, y: 100 }, { x: 0, y: 100 }];
    const points = cablePoints({ from: { x: 800, y: 50 }, over, to: { x: 40, y: 500 } });
    for (const peg of over) expect(Math.min(...points.map((p) => Math.hypot(p.x - peg.x, p.y - peg.y)))).toBeLessThan(8);
    expect(points[0]).toEqual({ x: 800, y: 50 });
    expect(points.at(-1)).toEqual({ x: 40, y: 500 });
    const between = points.filter((p) => p.x > 40 && p.x < 400 && p.y < 300);
    expect(Math.max(...between.map((p) => p.y))).toBeLessThan(170);
  });

  it('knows what it hangs across', () => {
    const long = { from: { x: 0, y: 0 }, to: { x: 2000, y: 0 } };
    const at = (x: number, y: number, size = 10) => ({ left: x, top: y, right: x + size, bottom: y + size });
    const { x, y } = cableMiddle(long);
    expect(crosses(long, at(x - 5, y - 5))).toBe(true);
    expect(crosses(long, at(x - 40, y - 5))).toBe(true); // between two of its points
    expect(crosses(long, at(x, 0))).toBe(false); // above it, where a straight line would run
    expect(crosses(long, at(x, y + 20))).toBe(false);
  });

  it('measures distance to the curve, not to a straight line', () => {
    expect(distanceToCable({ x: 50, y: 24 }, span)).toBeCloseTo(0, 1);
    expect(distanceToCable({ x: 50, y: 0 }, span)).toBeGreaterThan(15);
    expect(distanceToCable({ x: 3, y: 4 }, { from: { x: 0, y: 0 }, to: { x: 0, y: 0 } })).toBe(5);
  });

  it('picks the nearest of several cables within reach', () => {
    const lower = { from: { x: 0, y: 12 }, to: { x: 100, y: 12 } };
    const cables = [{ id: 'upper', ...span }, { id: 'lower', ...lower }];
    expect(nearestCable(cables, { x: 50, y: 25 }, 10)).toBe('upper');
    expect(nearestCable(cables, { x: 50, y: 34 }, 10)).toBe('lower');
    expect(nearestCable(cables, { x: 50, y: 60 }, 10)).toBeNull();
    expect(nearestCable([], { x: 0, y: 0 }, 10)).toBeNull();
  });
});

describe('a cable in motion', () => {
  const long = { from: { x: 0, y: 0 }, to: { x: 1000, y: 0 } };

  it('gives up the plug a hand is near, and its slack in between', () => {
    expect(partAt(long, { x: 40, y: 20 })).toBe('from');
    expect(partAt(long, { x: 960, y: 20 })).toBe('to');
    expect(partAt(long, cableMiddle(long))).toBe('middle');
    expect(partAt(span, { x: 20, y: 15 })).toBe('from'); // short ones too
    expect(partAt(span, cableMiddle(span))).toBe('middle');
  });

  it('lags behind when its ends move, swings past, and hangs still again', () => {
    const slack = new Slack();
    expect(slack.follow(long)).toBe(false); // it was hung there, not moved
    expect(slack.follow({ from: { x: 60, y: 0 }, to: { x: 1060, y: 0 } })).toBe(true);
    expect(slack.swing.x).toBe(-60);
    const path = Array.from({ length: 240 }, () => { slack.step(1 / 60); return slack.swing.x; });
    expect(Math.max(...path)).toBeGreaterThan(10);
    expect(slack.still).toBe(true);
    slack.follow({ from: { x: 9000, y: 0 }, to: { x: 10000, y: 0 } });
    expect(Math.abs(slack.swing.x)).toBeLessThan(400); // it isn't elastic
  });

  it('swings at its belly and never at its plugs', () => {
    const points = cablePoints({ ...long, swing: { x: 50, y: 20 } });
    expect([points[0], points.at(-1)]).toEqual([long.from, long.to]);
    expect(points[16].x).toBeCloseTo(550);
  });

  it('falls right off the wall once it is let go', () => {
    expect(fallen(span, 0)).toMatchObject(span);
    const { from, to } = fallen(span, FALL);
    expect(Math.min(from.y, to.y)).toBeGreaterThan(800);
  });
});

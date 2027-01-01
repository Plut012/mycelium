import { describe, expect, it } from 'vitest';
import { cableMiddle, cablePoints, crosses, distanceToCable, nearestCable } from '$lib/rack/cable.js';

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

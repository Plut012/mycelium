import { describe, expect, it } from 'vitest';
import { cableMiddle, cablePoints, distanceToCable, nearestCable } from '$lib/rack/cable.js';

const span = { from: { x: 0, y: 0 }, to: { x: 100, y: 0 } };

describe('cable', () => {
  it('starts and ends at its ports and hangs between them', () => {
    const points = cablePoints(span, 0.4);
    expect(points[0]).toEqual(span.from);
    expect(points.at(-1)).toEqual(span.to);
    expect(cableMiddle(span, 0.4)).toEqual({ x: 50, y: 40 });
  });

  it('measures distance to the curve, not to a straight line', () => {
    expect(distanceToCable({ x: 50, y: 40 }, span, 0.4)).toBeCloseTo(0, 1);
    expect(distanceToCable({ x: 50, y: 0 }, span, 0.4)).toBeGreaterThan(20);
    expect(distanceToCable({ x: 3, y: 4 }, { from: { x: 0, y: 0 }, to: { x: 0, y: 0 } })).toBe(5);
  });

  it('picks the nearest of several cables within reach', () => {
    const lower = { from: { x: 0, y: 12 }, to: { x: 100, y: 12 } };
    const cables = [{ id: 'upper', ...span }, { id: 'lower', ...lower }];
    expect(nearestCable(cables, { x: 50, y: 41 }, 10)).toBe('upper');
    expect(nearestCable(cables, { x: 50, y: 49 }, 10)).toBe('lower');
    expect(nearestCable(cables, { x: 50, y: 70 }, 10)).toBeNull();
    expect(nearestCable([], { x: 0, y: 0 }, 10)).toBeNull();
  });
});

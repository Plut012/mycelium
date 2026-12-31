/** The shape of a hanging cable, and finding the one nearest a point. */

/** Rack coordinates: pixels from the rack's top left corner at 100% zoom. */
export interface Point {
  x: number;
  y: number;
}

export interface Span {
  from: Point;
  to: Point;
}

export const DEFAULT_DROOP = 0.4;

/** How far from a cable a click still counts, in screen pixels. */
export const CABLE_REACH = 10;

const SEGMENTS = 32;

/** `t` runs from 0 at one end to 1 at the other. Longer cables hang lower. */
function pointAlong({ from, to }: Span, droop: number, t: number): Point {
  const sag = droop * Math.hypot(to.x - from.x, to.y - from.y);
  return {
    x: from.x + t * (to.x - from.x),
    y: from.y + t * (to.y - from.y) + sag * 4 * t * (1 - t),
  };
}

export function cablePoints(span: Span, droop = DEFAULT_DROOP): Point[] {
  return Array.from({ length: SEGMENTS + 1 }, (_, i) => pointAlong(span, droop, i / SEGMENTS));
}

export function cableMiddle(span: Span, droop = DEFAULT_DROOP): Point {
  return pointAlong(span, droop, 0.5);
}

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length2 = dx * dx + dy * dy;
  const along = length2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / length2 : 0;
  const t = Math.max(0, Math.min(1, along));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

export function distanceToCable(p: Point, span: Span, droop = DEFAULT_DROOP): number {
  const points = cablePoints(span, droop);
  let nearest = Infinity;
  for (let i = 1; i < points.length; i++) {
    nearest = Math.min(nearest, distanceToSegment(p, points[i - 1], points[i]));
  }
  return nearest;
}

/**
 * The cable nearest a point, or null if none is within reach. Nearest rather
 * than topmost, so cables that run close together can all be picked.
 */
export function nearestCable(
  cables: (Span & { id: string })[],
  at: Point,
  reach: number,
  droop = DEFAULT_DROOP,
): string | null {
  let best: string | null = null;
  let bestDistance = reach;
  for (const cable of cables) {
    const distance = distanceToCable(at, cable, droop);
    if (distance <= bestDistance) {
      best = cable.id;
      bestDistance = distance;
    }
  }
  return best;
}

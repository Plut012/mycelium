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

/** How far a cable hangs, as a share of its length. */
const DROOP = 0.24;

/** No cable hangs further than this, so a long one stays on the screen. */
const MAX_SAG = 130;

/** How far from a cable a click still counts, in screen pixels. */
export const CABLE_REACH = 10;

const SEGMENTS = 32;

/** `t` runs from 0 at one end to 1 at the other. Longer cables hang lower. */
function pointAlong({ from, to }: Span, t: number): Point {
  const sag = Math.min(MAX_SAG, DROOP * Math.hypot(to.x - from.x, to.y - from.y));
  return {
    x: from.x + t * (to.x - from.x),
    y: from.y + t * (to.y - from.y) + sag * 4 * t * (1 - t),
  };
}

export function cablePoints(span: Span): Point[] {
  return Array.from({ length: SEGMENTS + 1 }, (_, i) => pointAlong(span, i / SEGMENTS));
}

export function cableMiddle(span: Span): Point {
  return pointAlong(span, 0.5);
}

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length2 = dx * dx + dy * dy;
  const along = length2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / length2 : 0;
  const t = Math.max(0, Math.min(1, along));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

export function distanceToCable(p: Point, span: Span): number {
  const points = cablePoints(span);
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
): string | null {
  let best: string | null = null;
  let bestDistance = reach;
  for (const cable of cables) {
    const distance = distanceToCable(at, cable);
    if (distance <= bestDistance) {
      best = cable.id;
      bestDistance = distance;
    }
  }
  return best;
}

/** A rectangle on the wall. */
export interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Whether a cable hangs across an area, such as the control under a hand. */
export function crosses(span: Span, { left, top, right, bottom }: Area): boolean {
  const inside = (p: Point) => p.x >= left && p.x <= right && p.y >= top && p.y <= bottom;
  const points = cablePoints(span);
  return points.some((p, i) => {
    if (inside(p)) return true;
    if (i === 0) return false;
    // A long cable's points are far apart, so look between them too
    const a = points[i - 1];
    const steps = Math.ceil(Math.hypot(p.x - a.x, p.y - a.y) / 8);
    for (let s = 1; s < steps; s++) {
      if (inside({ x: a.x + ((p.x - a.x) * s) / steps, y: a.y + ((p.y - a.y) * s) / steps })) return true;
    }
    return false;
  });
}

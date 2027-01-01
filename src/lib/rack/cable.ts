/** The shape of a hanging cable, how it swings and falls, and finding the one nearest a point. */

import { FEEL, Spring } from './motion.js';

/** Rack coordinates: pixels from the rack's top left corner at 100% zoom. */
export interface Point {
  x: number;
  y: number;
}

export interface Span {
  from: Point;
  to: Point;
  /** Pegs it lies over on the way, in order. */
  over?: Point[];
  /** How far its belly has swung from where it hangs at rest. */
  swing?: Point;
}

/** How far a cable hangs, as a share of its length. */
const DROOP = 0.24;

/** No cable hangs further than this, so a long one stays on the screen. */
const MAX_SAG = 130;

/** A cable dressed over pegs is pulled tighter than one left to hang. */
const DRESSED = 0.15;

/** How far from a cable a click still counts, in screen pixels. */
export const CABLE_REACH = 10;

const SEGMENTS = 32;

/** One stretch between two holds. `t` runs from 0 at one end to 1 at the other. */
function pointAlong(from: Point, to: Point, sag: number, t: number): Point {
  return {
    x: from.x + t * (to.x - from.x),
    y: from.y + t * (to.y - from.y) + sag * 4 * t * (1 - t),
  };
}

const along = (from: Point, to: Point, sag: number) =>
  Array.from({ length: SEGMENTS + 1 }, (_, i) => pointAlong(from, to, sag, i / SEGMENTS));

/** Longer cables hang lower. Over pegs, each stretch hangs by how far across it goes. */
export function cablePoints({ from, to, over = [], swing }: Span): Point[] {
  if (!over.length) {
    const rest = along(from, to, Math.min(MAX_SAG, DROOP * Math.hypot(to.x - from.x, to.y - from.y)));
    return swing ? rest.map((p, i) => {
      const loose = 4 * (i / SEGMENTS) * (1 - i / SEGMENTS);
      return { x: p.x + swing.x * loose, y: p.y + swing.y * loose };
    }) : rest;
  }
  const holds = [from, ...over, to];
  return holds.slice(1).flatMap((end, i) => {
    const start = holds[i];
    const stretch = along(start, end, DRESSED * Math.abs(end.x - start.x));
    const points = stretch.slice(i ? 1 : 0, end === to ? undefined : -1);
    if (end === to) return points;
    // It bends round the peg rather than folding over it
    const next = holds[i + 2];
    const after = pointAlong(end, next, DRESSED * Math.abs(next.x - end.x), 1 / SEGMENTS);
    const before = points.at(-1)!;
    return [...points, ...[0.25, 0.5, 0.75].map((t) => ({
      x: (1 - t) ** 2 * before.x + 2 * t * (1 - t) * end.x + t * t * after.x,
      y: (1 - t) ** 2 * before.y + 2 * t * (1 - t) * end.y + t * t * after.y,
    }))];
  });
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

/** A plug comes out if the cable is held this close to it, as a share of its length or in pixels. */
const NEAR_PLUG = 0.3;
const PLUG_REACH = 150;

/** What a hand on a cable has hold of: the plug at one end, or the slack between them. */
export function partAt(span: Span, at: Point): 'from' | 'to' | 'middle' {
  const points = cablePoints(span);
  let length = 0;
  let nearest = { distance: Infinity, along: 0 };
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    length += Math.hypot(b.x - a.x, b.y - a.y);
    const distance = distanceToSegment(at, a, b);
    if (distance < nearest.distance) nearest = { distance, along: length };
  }
  const near = Math.min(NEAR_PLUG * length, PLUG_REACH);
  if (nearest.along <= near) return 'from';
  return length - nearest.along <= near ? 'to' : 'middle';
}

/** The slack of a cable, which lags behind its ends and swings after them. */
export class Slack {
  private x = new Spring(0, FEEL.cable);
  private y = new Spring(0, FEEL.cable);
  private ends: Point | null = null;

  /** Its ends are here now. Returns whether that set it swinging. */
  follow({ from, to }: Span): boolean {
    const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    const last = this.ends;
    this.ends = middle;
    if (!last) return false;
    const room = 40 + 0.3 * Math.hypot(to.x - from.x, to.y - from.y);
    this.x.position = Math.max(-room, Math.min(room, this.x.position + last.x - middle.x));
    this.y.position = Math.max(-room, Math.min(room, this.y.position + last.y - middle.y));
    return !this.still;
  }
  step(seconds: number): void {
    this.x.step(seconds);
    this.y.step(seconds);
  }
  /** Put the belly here, as a hand that lets go of it does. */
  pluck(by: Point): void {
    this.x.position = by.x;
    this.y.position = by.y;
  }
  rest(): void {
    this.x.place(0);
    this.y.place(0);
  }
  get swing(): Point { return { x: this.x.position, y: this.y.position }; }
  get still(): boolean { return [this.x, this.y].every((s) => Math.abs(s.position) < 0.3 && Math.abs(s.velocity) < 4); }
}

/** How long a dropped cable is worth drawing, in seconds. */
export const FALL = 0.75;

/** A cable some seconds after both its plugs came out: it drops, one end a little ahead. */
export function fallen({ from, to, over, swing }: Span, seconds: number): Span {
  const drop = 1900 * seconds * seconds;
  const pull = (to.x - from.x) * 0.12 * Math.min(1, seconds / 0.3);
  return {
    from: { x: from.x + pull, y: from.y + drop * 1.12 },
    to: { x: to.x - pull, y: to.y + drop * 0.88 },
    swing: { x: swing?.x ?? 0, y: (swing?.y ?? 0) - Math.min(90, drop * 0.12) + (over ? 30 : 0) },
  };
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

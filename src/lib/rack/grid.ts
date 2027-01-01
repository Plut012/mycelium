/** The wall's grid: one peg hole per cell. Positions and sizes are in cells, never pixels. */

/** Pixels per cell at 100% zoom. */
export const CELL = 72;

/** Cells left empty between modules that nobody has placed by hand. */
export const GAP = 1;

export interface Cell { x: number; y: number }
export interface Size { w: number; h: number }
export interface Placed { id: string; position: Cell; size: Size }

/** Whether something of this size can sit here without touching a neighbour. */
export function isFree(at: Cell, size: Size, others: Placed[], exceptId?: string): boolean {
  return !others.some(({ id, position: p, size: s }) =>
    id !== exceptId &&
    at.x < p.x + s.w && at.x + size.w > p.x &&
    at.y < p.y + s.h && at.y + size.h > p.y);
}

/**
 * The free place nearest to where something is wanted, so there is always one.
 * `gap` keeps that many cells clear around it.
 */
export function nearestFree(wanted: Cell, size: Size, others: Placed[], { exceptId, gap = 0 }: { exceptId?: string; gap?: number } = {}): Cell {
  const grown = { w: size.w + 2 * gap, h: size.h + 2 * gap };
  const near = { x: Math.round(wanted.x), y: Math.round(wanted.y) };
  let best = near;
  let bestDistance = Infinity;
  // Look at squares that grow around it, until none further out could be nearer
  for (let r = 0; r - 1 <= bestDistance; r++) {
    for (let y = near.y - r; y <= near.y + r; y++) {
      const edge = Math.abs(y - near.y) === r;
      for (let x = near.x - r; x <= near.x + r; x += edge ? 1 : 2 * r || 1) {
        // Beside rather than above or below, when it's as near
        const distance = Math.hypot(x - wanted.x, (y - wanted.y) * 1.001);
        if (distance < bestDistance && isFree({ x: x - gap, y: y - gap }, grown, others, exceptId)) {
          best = { x, y };
          bestDistance = distance;
        }
      }
    }
  }
  return best;
}

/** The rack's grid. Positions and sizes are in cells, never pixels. */

/** Pixels per cell at 100% zoom. */
export const CELL = 72;

/** The grid is never smaller than this, and grows to hold what's on it. */
const MIN_COLS = 24;
const MIN_ROWS = 16;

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

/** Cells needed to hold everything, counted from the top left corner. */
export function gridSize(placed: Placed[]): Size {
  return {
    w: Math.max(MIN_COLS, ...placed.map((m) => m.position.x + m.size.w)),
    h: Math.max(MIN_ROWS, ...placed.map((m) => m.position.y + m.size.h)),
  };
}

/** The nearest place to this one that is inside the grid. */
export function keepInside(at: Cell, size: Size, grid: Size): Cell {
  return {
    x: Math.max(0, Math.min(grid.w - size.w, at.x)),
    y: Math.max(0, Math.min(grid.h - size.h, at.y)),
  };
}

/** The first gap that fits, reading left to right and then down. */
export function findGap(size: Size, others: Placed[]): Cell {
  const { w } = gridSize(others);
  for (let y = 0; ; y++) { // ends below the lowest module at the latest
    for (let x = 0; x <= w - size.w; x++) {
      if (isFree({ x, y }, size, others)) return { x, y };
    }
  }
}

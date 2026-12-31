/** The rack's grid. Positions and sizes are in cells, never pixels. */

/** Pixels per cell at 100% zoom. */
export const CELL = 72;

export const GRID_COLS = 24;
export const GRID_ROWS = 16;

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

/** The nearest place to this one that is inside the grid. */
export function keepInside(at: Cell, size: Size): Cell {
  return {
    x: Math.max(0, Math.min(GRID_COLS - size.w, at.x)),
    y: Math.max(0, Math.min(GRID_ROWS - size.h, at.y)),
  };
}

/** The first gap that fits, reading left to right and then down. */
export function findGap(size: Size, others: Placed[]): Cell {
  for (let y = 0; y <= GRID_ROWS - size.h; y++) {
    for (let x = 0; x <= GRID_COLS - size.w; x++) {
      if (isFree({ x, y }, size, others)) return { x, y };
    }
  }
  return { x: 0, y: 0 };
}

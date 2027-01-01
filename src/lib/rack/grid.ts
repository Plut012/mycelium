/** The wall's grid: one peg hole per cell. Positions and sizes are in cells, never pixels. */

/** Pixels per cell at 100% zoom. */
export const CELL = 72;

/** New modules fill rows this wide, or as wide as what is already there. */
const ROW_CELLS = 24;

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

/** The first place that fits with a gap around it, reading left to right and then down. */
export function findGap(size: Size, others: Placed[]): Cell {
  const grow = (s: Size) => ({ w: s.w + GAP, h: s.h + GAP });
  const width = Math.max(ROW_CELLS, ...others.map((m) => m.position.x + m.size.w));
  const padded = others.map((m) => ({ ...m, size: grow(m.size) }));
  for (let y = 0; ; y++) { // ends below the lowest module at the latest
    for (let x = 0; x <= width - size.w; x++) {
      if (isFree({ x, y }, grow(size), padded)) return { x, y };
    }
  }
}

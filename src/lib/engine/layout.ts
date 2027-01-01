/**
 * Arranging a patch so signal reads left to right. Pure: it only decides where
 * things go, and gives the same answer for the same patch every time.
 */

import { GAP, type Cell } from '$lib/rack/grid.js';
import type { ModuleCategory } from './Module.js';

interface Item {
  id: string;
  size: { w: number; h: number };
  category: ModuleCategory;
}

interface Link {
  from: string;
  to: string;
  kind: 'audio' | 'control' | 'spore';
}

/** Modules stacked from top to bottom. Modulators hang beneath what they modulate. */
type Column = (Item & { hangs?: boolean })[];

/** Width to height of a laptop's wall. Rows wrap to fill that shape. */
const WALL_SHAPE = 1.5;

/** Cells between a patch's rows, and above a modulator. The pegs along the middle hold cables. */
const AISLE = 2;

/** The furthest apart two pegs under one cable can be. */
const REACH = 6;

export interface Arrangement<L extends Link = Link> {
  /** A cell for every module. */
  places: Map<string, Cell>;
  /** The pegs each cable lies over, for those that go to another row or up from a modulator. */
  pegs: Map<L, Cell[]>;
}

/**
 * Sources go left and outputs right, by distance along the signal path.
 * Modulators sit beneath what they modulate. Separate patches get rows of their
 * own, and modules with no cables share the last. A gap around each leaves room
 * for cables to hang. Where a path wraps, its cable runs along the aisle and down
 * the left side, and a modulator's goes up beside it, so neither hangs across a
 * machine.
 */
export function arrange<L extends Link>(modules: Item[], connections: L[]): Arrangement<L> {
  const byId = new Map(modules.map((m) => [m.id, m]));
  const links = connections.filter((c) => c.from !== c.to && byId.has(c.from) && byId.has(c.to));

  const patches = connected(modules, links);
  const groups = patches.filter((p) => p.length > 1).map((p) => columnsOf(p, links));
  groups.push(patches.filter((p) => p.length === 1)); // each loose module is a column

  const places = new Map<string, Cell>();
  /** Which row each module is in, and the aisle of pegs beneath it. */
  const rowOf = new Map<string, number>();
  const aisles: number[] = [];
  /** The column of free pegs to the right of a stack with modulators in it. */
  const besideOf = new Map<string, number>();
  let y = 0;
  for (const columns of groups) {
    const rows = wrap(columns);
    rows.forEach((row, i) => {
      let x = 0;
      for (const column of row) {
        let below = y;
        column.forEach(({ id, size }, i) => {
          if (i) below += spaceAbove(column[i]);
          places.set(id, { x, y: below });
          rowOf.set(id, aisles.length);
          if (column.some((m) => m.hangs)) besideOf.set(id, x + Math.max(...column.map((m) => m.size.w)) + 1);
          below += size.h;
        });
        x += widthOf(column) + GAP;
      }
      const bottom = y + Math.max(...row.map(heightOf));
      aisles.push(bottom + 1);
      y = bottom + (i < rows.length - 1 ? AISLE : GAP);
    });
  }

  const pegs = new Map<L, Cell[]>();
  for (const link of links) {
    const from = rowOf.get(link.from)!;
    const to = rowOf.get(link.to)!;
    const source = places.get(link.from)!;
    const target = places.get(link.to)!;
    const { size } = byId.get(link.from)!;
    const sourceFoot = source.y + size.h;
    const foot = { x: target.x, y: target.y + byId.get(link.to)!.size.h };
    const beside = besideOf.get(link.from);
    if (from < to) {
      // With modulators beneath it, the cable first gets clear of them
      const round = beside !== undefined && sourceFoot + 1 < aisles[from] ? [{ x: beside, y: sourceFoot + 1 }, { x: beside, y: aisles[from] }] : [];
      pegs.set(link, [...round, ...dress(round.length ? beside! : source.x + size.w, foot, aisles.slice(from, to))]);
    } else if (beside !== undefined && target.x === source.x && target.y < source.y) {
      pegs.set(link, [{ x: beside, y: sourceFoot - 1 }, { x: beside, y: foot.y + 1 }]);
    }
  }
  return { places, pegs };
}

/**
 * The pegs for a cable from a machine's right edge to another's bottom left
 * corner, through the aisles between them. It goes down the left side, past whole
 * rows if need be, and clear of the machine it's going to if that one comes first.
 */
function dress(right: number, corner: Cell, aisles: number[]): Cell[] {
  const pegs: Cell[] = [];
  let x = right;
  const run = (to: number, y: number) => {
    const stretches = Math.max(1, Math.ceil(Math.abs(x - to) / REACH));
    for (let i = 1; i <= stretches; i++) pegs.push({ x: Math.round(x + ((to - x) * i) / stretches), y });
    x = to;
  };
  const side = -1; // the column of pegs beside the rows
  const first = corner.x === 0;
  aisles.forEach((y, i) => run(i < aisles.length - 1 || first ? side : corner.x, y));
  if (first) pegs.push({ x: side, y: corner.y - 1 });
  return pegs;
}

const spaceAbove = (module: Column[number]) => (module.hangs ? AISLE : GAP);
/** With modulators, it has a column of pegs to itself beside them. */
const widthOf = (column: Column) => Math.max(...column.map((m) => m.size.w)) + (column.some((m) => m.hangs) ? 1 : 0);
const heightOf = (column: Column) => column.reduce((sum, m, i) => sum + m.size.h + (i ? spaceAbove(m) : 0), 0);

/** Modules grouped by whether any cable joins them, however indirectly. */
function connected(modules: Item[], links: Link[]): Item[][] {
  const groupOf = new Map(modules.map((m) => [m.id, new Set([m.id])]));
  for (const { from, to } of links) {
    const a = groupOf.get(from)!;
    const b = groupOf.get(to)!;
    if (a === b) continue;
    for (const id of b) {
      a.add(id);
      groupOf.set(id, a);
    }
  }
  return [...new Set(groupOf.values())].map((ids) => modules.filter((m) => ids.has(m.id)));
}

/** One patch as columns, from sources to outputs. */
function columnsOf(patch: Item[], links: Link[]): Column[] {
  const beneath = modulatorsBeneath(patch, links);
  const hanging = new Set([...beneath.values()].flat());
  const path = patch.filter((m) => !hanging.has(m));

  // Notes and sound make the path. So does control from a source, which sets
  // the pitch. Other control, such as an effect's drift, often runs backwards.
  const onPath = new Map(path.map((m) => [m.id, m]));
  const steps = links.filter(({ from, to, kind }) =>
    onPath.has(from) && onPath.has(to) &&
    (kind !== 'control' || onPath.get(from)!.category === 'source'));

  const depths = depthsOf(path, steps);
  const columns: Column[] = [];
  for (const module of path) (columns[depths.get(module.id)!] ??= []).push(module);

  // Keep parallel lines from crossing: follow the order of whatever feeds them
  const height = new Map<string, number>();
  const feed = ({ id }: Item) =>
    Math.min(...steps.flatMap((s) => (s.to === id && height.has(s.from) ? height.get(s.from)! : [])));
  const filled = columns.filter(Boolean);
  for (const column of filled) {
    const order = new Map(column.map((m) => [m, feed(m)]));
    column.sort((a, b) => order.get(a)! - order.get(b)! || 0);
    column.forEach((m, i) => height.set(m.id, i));
  }
  const withModulators = (m: Item): Column => [
    { ...m, hangs: hanging.has(m) }, ...(beneath.get(m.id) ?? []).flatMap(withModulators),
  ];
  return filled.map((column) => column.flatMap(withModulators));
}

/**
 * Modulators that only send control, listed by the module they hang beneath: the
 * first one they modulate. One that never reaches the path isn't listed.
 */
function modulatorsBeneath(patch: Item[], links: Link[]): Map<string, Item[]> {
  const waiting = new Set(patch.filter((m) => {
    const out = links.filter((l) => l.from === m.id);
    return m.category === 'modulation' && out.length > 0 && out.every((l) => l.kind === 'control');
  }));
  const beneath = new Map<string, Item[]>();
  const settled = patch.filter((m) => !waiting.has(m)).map((m) => m.id);
  for (const target of settled) { // grows as modulators settle beneath others
    for (const m of [...waiting]) {
      if (!links.some((l) => l.from === m.id && l.to === target)) continue;
      waiting.delete(m);
      beneath.set(target, [...(beneath.get(target) ?? []), m]);
      settled.push(m.id);
    }
  }
  return beneath;
}

/** How many steps each module is from the start of the path, at its furthest. */
function depthsOf(path: Item[], steps: Link[]): Map<string, number> {
  const next = new Map(path.map((m) => [m.id, steps.filter((s) => s.from === m.id).map((s) => s.to)]));
  const fed = new Set(steps.map((s) => s.to));

  // Walk from the sources, so a loop is cut where it runs back towards them.
  const walkFirst = (m: Item) => (fed.has(m.id) ? 2 : 0) + (m.category === 'source' ? 0 : 1);
  const starts = [...path].sort((a, b) => walkFirst(a) - walkFirst(b));
  const state = new Map<string, 'open' | 'done'>();
  const order: string[] = []; // every module comes before those that feed it
  const forward = new Map<string, string[]>();
  const visit = (id: string) => {
    state.set(id, 'open');
    const ahead = next.get(id)!.filter((to) => {
      if (!state.has(to)) visit(to);
      return state.get(to) === 'done';
    });
    forward.set(id, ahead);
    state.set(id, 'done');
    order.push(id);
  };
  for (const { id } of starts) if (!state.has(id)) visit(id);

  const depths = new Map(path.map((m) => [m.id, 0]));
  for (const id of order.reverse()) {
    for (const to of forward.get(id)!) depths.set(to, Math.max(depths.get(to)!, depths.get(id)! + 1));
  }

  // Outputs end the line, even when another branch is longer
  const outputs = path.filter((m) => m.category === 'output');
  const others = path.filter((m) => m.category !== 'output');
  const last = Math.max(-1, ...others.map((m) => depths.get(m.id)!));
  for (const { id } of outputs) depths.set(id, last + 1);
  return depths;
}

/** Break columns into the rows that can be seen largest, each as even as it can be. */
function wrap(columns: Column[]): Column[][] {
  if (columns.length === 0) return [];
  const rowsAt = (width: number) => {
    const rows: Column[][] = [];
    let used = Infinity;
    for (const column of columns) {
      const w = widthOf(column);
      if (used + GAP + w > width) {
        rows.push([]);
        used = -GAP;
      }
      rows.at(-1)!.push(column);
      used += GAP + w;
    }
    return rows;
  };
  const widest = Math.max(...columns.map(widthOf));
  const whole = columns.reduce((sum, c) => sum + widthOf(c) + GAP, -GAP);
  let best = { rows: [columns], size: Infinity };
  for (let width = whole; width >= widest; width--) {
    const rows = rowsAt(width);
    const height = rows.reduce((sum, row) => sum + Math.max(...row.map(heightOf)) + AISLE, -AISLE);
    const size = Math.max(width, height * WALL_SHAPE);
    if (size < best.size || (size === best.size && rows.length === best.rows.length)) best = { rows, size };
  }
  return best.rows;
}

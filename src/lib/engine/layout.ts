/**
 * Arranging a patch so signal reads left to right. Pure: it only decides where
 * things go, and gives the same answer for the same patch every time.
 */

import { GAP } from '$lib/rack/grid.js';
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

/** Modules stacked from top to bottom. */
type Column = Item[];

/** Rows wrap at this many cells, unless a single module is wider. */
const ROW_WIDTH = 19;

/**
 * A cell for every module. Sources go left and outputs right, by distance along
 * the signal path. Modulators sit beneath what they modulate. Separate patches
 * get rows of their own, and modules with no cables share the last. A gap around
 * each leaves room for cables to hang.
 */
export function arrange(modules: Item[], connections: Link[]): Map<string, { x: number; y: number }> {
  const byId = new Map(modules.map((m) => [m.id, m]));
  const links = connections.filter((c) => c.from !== c.to && byId.has(c.from) && byId.has(c.to));

  const patches = connected(modules, links);
  const groups = patches.filter((p) => p.length > 1).map((p) => columnsOf(p, links));
  groups.push(patches.filter((p) => p.length === 1)); // each loose module is a column

  const placed = new Map<string, { x: number; y: number }>();
  let y = 0;
  for (const columns of groups) {
    for (const row of wrap(columns)) {
      let x = 0;
      for (const column of row) {
        let below = y;
        for (const { id, size } of column) {
          placed.set(id, { x, y: below });
          below += size.h + GAP;
        }
        x += widthOf(column) + GAP;
      }
      y += Math.max(...row.map(heightOf)) + GAP;
    }
  }
  return placed;
}

const widthOf = (column: Column) => Math.max(...column.map((m) => m.size.w));
const heightOf = (column: Column) => column.reduce((sum, m) => sum + m.size.h + GAP, -GAP);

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
  const withModulators = (m: Item): Item[] => [m, ...(beneath.get(m.id) ?? []).flatMap(withModulators)];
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

/** Break columns into as few rows as fit, with the rows as even as they can be. */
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
  const fewest = rowsAt(ROW_WIDTH).length;
  let width = Math.max(...columns.map(widthOf));
  while (rowsAt(width).length > fewest) width++;
  return rowsAt(width);
}

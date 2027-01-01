/** A machine in the hand: lifted off the wall or out of a drawer, and where it would go. No looks. */

import type { Drawer, ModuleManifest } from '$lib/engine/Module.js';
import type { Connection } from '$lib/engine/Rack.js';
import { moduleRegistry } from '$lib/modules/registry.js';
import { addModule, connections, modules, removeModule, together, updateModulePosition } from '$lib/store/rack.svelte.js';
import { distanceToCable, type Point } from './cable.js';
import { drawers } from './drawers.svelte.js';
import { CELL, isFree, nearestFree, type Cell, type Size } from './grid.js';
import { history } from './history.svelte.js';
import { insertInto, wayInto, wayThrough } from './joining.js';
import { patching } from './patching.svelte.js';
import { view } from './view.svelte.js';

interface Grip {
  /** Null for one that came out of a drawer and isn't on the wall yet. */
  moduleId: string | null;
  manifest: ModuleManifest;
  size: Size;
  /** Where on the machine the hand has it, in cells from its top left corner. */
  hold: Cell;
}

export interface Move extends Grip {
  /** Where its corner is, in parts of a cell. */
  hand: Cell;
  /** The cell it would land on if let go now: the nearest with room. */
  at: Cell;
  /** Whether it's at the drawers, and would go in. */
  away: boolean;
  /** The cable it would go in the middle of, and the jacks that cable would use. */
  into: { cable: string; in: string; out: string } | null;
}

/** How far a machine is pulled from its place before the drawer makes way, in pixels. */
const PULL = 70;
/** How near its middle a cable must run for a machine to go in it, as a share of its shorter side. */
const MIDDLE = 0.32;

let grip = $state.raw<Grip | null>(null);
/** The hand, in pixels from the wall's top left corner. */
let pointer = $state.raw<Point>({ x: 0, y: 0 });
let atDrawers = $state(false);
/** Where it was taken out of its drawer, until it's clear of it. */
let takenAt: Point | null = null;
/** The machine that was let go last, and where, so it can be seen to travel from there. */
let dropped: { moduleId: string; hand: Cell } | null = null;

const sizeOf = (m: ModuleManifest): Size => ({ w: m.gridWidth ?? 3, h: m.gridHeight ?? 4 });

function cableUnder(hand: Cell, { moduleId, manifest, size }: Grip): Move['into'] {
  const middle = { x: (hand.x + size.w / 2) * CELL, y: (hand.y + size.h / 2) * CELL };
  let nearest = MIDDLE * Math.min(size.w, size.h) * CELL;
  let best: Move['into'] = null;
  if (!patching.shown) return null;
  for (const hung of patching.cables) {
    const distance = distanceToCable(middle, hung);
    if (distance >= nearest) continue;
    const cable = connections.value.find((c) => c.id === hung.id) as Connection;
    const way = moduleId ? wayInto(cable, moduleId) : wayThrough(cable, manifest);
    if (way) [nearest, best] = [distance, { cable: hung.id, ...way }];
  }
  return best;
}

const current = $derived.by((): Move | null => {
  if (!grip) return null;
  const p = view.toRack(pointer);
  const hand = { x: p.x / CELL - grip.hold.x, y: p.y / CELL - grip.hold.y };
  return {
    ...grip,
    hand,
    at: atDrawers ? hand : nearestFree(hand, grip.size, modules.value, { exceptId: grip.moduleId ?? undefined }),
    away: atDrawers,
    into: atDrawers ? null : cableUnder(hand, grip),
  };
});

export const moving = {
  /** The machine in the hand, if any. */
  get current() { return current; },

  /** What letting go would do, where its landing doesn't show it. */
  get saying(): string {
    if (current?.away) return current.moduleId ? 'Put away' : '';
    return current?.into ? 'Wire it in' : '';
  },

  /** The drawer that's out: the one that would receive what's in the hand, or else the one someone opened. */
  get drawer(): Drawer | null {
    if (grip) return atDrawers ? grip.manifest.drawer : null;
    return drawers.open;
  },

  /** Take a machine off the wall. */
  lift(moduleId: string, at: Point): void {
    const module = modules.value.find((m) => m.id === moduleId);
    if (!module) return;
    const p = view.toRack(at);
    drawers.close();
    patching.closeTray();
    pointer = at;
    atDrawers = false;
    takenAt = null;
    grip = {
      moduleId,
      manifest: module.manifest,
      size: { ...module.size },
      hold: { x: p.x / CELL - module.position.x, y: p.y / CELL - module.position.y },
    };
  },

  /** Take a machine out of its drawer. `hold` is where the hand has it, in cells. */
  take(type: string, hold: Cell, at: Point): void {
    const manifest = moduleRegistry.get(type)?.manifest;
    if (!manifest) return;
    pointer = takenAt = at;
    atDrawers = true;
    grip = { moduleId: null, manifest, size: sizeOf(manifest), hold };
  },

  moveTo(at: Point): void {
    pointer = at;
    const pulled = takenAt && Math.hypot(at.x - takenAt.x, at.y - takenAt.y) > PULL;
    if (pulled) takenAt = null;
    atDrawers = drawers.isAt(at, view.height, atDrawers && !pulled);
  },

  /** Let go: it bolts on where it was shown to, goes into a cable, or is put away. */
  letGo(): void {
    const move = current;
    grip = null;
    if (!move) return;
    const { moduleId, manifest, hand, at, into, away } = move;
    if (away) {
      if (moduleId) moving.putAway(moduleId);
      return;
    }
    together(() => {
      const id = moduleId ?? addModule(manifest.id, at)?.id;
      if (!id) return;
      dropped = { moduleId: id, hand };
      if (moduleId) updateModulePosition(moduleId, at);
      if (into) insertInto(into.cable, id);
    });
    // An open drawer comes back, unless it would cover what was just hung
    const foot = view.fromRack({ x: 0, y: (at.y + move.size.h) * CELL }).y;
    if (foot > view.height - drawers.reach) drawers.close();
    if (!moduleId && dropped) view.reveal(dropped.moduleId);
  },

  /** Think better of it, and leave everything as it was. */
  cancel(): void { grip = null; },

  /** Where a machine was let go, the first time it's asked after that. */
  droppedFrom(moduleId: string): Cell | null {
    const from = dropped?.moduleId === moduleId ? dropped.hand : null;
    if (from) dropped = null;
    return from;
  },

  /** Hang a machine where there's room, as near as can be to the middle of the view. */
  hang(type: string): string | null {
    const manifest = moduleRegistry.get(type)?.manifest;
    if (!manifest) return null;
    const size = sizeOf(manifest);
    const middle = view.toRack(view.middle);
    const wanted = { x: middle.x / CELL - size.w / 2, y: middle.y / CELL - size.h / 2 };
    const added = addModule(type, nearestFree(wanted, size, modules.value, { gap: 1 }));
    if (added) view.reveal(added.id);
    return added?.id ?? null;
  },

  putAway(moduleId: string): void {
    const module = modules.value.find((m) => m.id === moduleId);
    if (!module) return;
    const text = `${module.manifest.name} is back in its drawer.`;
    removeModule(moduleId);
    history.offer(text);
  },

  /** Shift a machine by a cell, or on past whatever is in the way. */
  nudge(moduleId: string, by: Cell): void {
    const module = modules.value.find((m) => m.id === moduleId);
    if (!module) return;
    let at = module.position;
    do at = { x: at.x + by.x, y: at.y + by.y };
    while (!isFree(at, module.size, modules.value, moduleId));
    updateModulePosition(moduleId, at);
    view.reveal(moduleId);
  },
};

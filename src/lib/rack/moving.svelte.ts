/** Moving a module by dragging it from cell to cell. No looks. */

import { modules, updateModulePosition } from '$lib/store/rack.svelte.js';
import { CELL, gridSize, isFree, keepInside, type Cell, type Placed, type Size } from './grid.js';
import { view } from './view.svelte.js';

/** The parts of a pointer event that matter here. */
export interface MovePointer {
  pointerId: number;
  clientX: number;
  clientY: number;
}

export interface Move {
  moduleId: string;
  /** The cell it would land on if dropped now. */
  at: Cell;
  size: Size;
  /** False while another module is in the way. */
  valid: boolean;
}

let grip: { pointer: MovePointer; from: Cell } | null = null;
let current = $state.raw<Move | null>(null);

export const moving = {
  /** The module being dragged, if any. */
  get current() { return current; },

  start(pointer: MovePointer, moduleId: string): void {
    const module = modules.value.find((m) => m.id === moduleId);
    if (!module) return;
    const { position, size } = module;
    grip = { pointer, from: { ...position } };
    current = { moduleId, at: { ...position }, size, valid: true };
  },

  move(pointer: MovePointer): void {
    if (!current || grip?.pointer.pointerId !== pointer.pointerId) return;
    const { moduleId, size } = current;
    const step = CELL * view.zoom;
    const at = keepInside({
      x: Math.round(grip.from.x + (pointer.clientX - grip.pointer.clientX) / step),
      y: Math.round(grip.from.y + (pointer.clientY - grip.pointer.clientY) / step),
    }, size, gridSize(modules.value));
    current = { moduleId, at, size, valid: isFree(at, size, modules.value, moduleId) };
  },

  /** Let go. It stays where it was if something is in the way. */
  drop(pointer: MovePointer): void {
    if (!current || grip?.pointer.pointerId !== pointer.pointerId) return;
    if (current.valid) updateModulePosition(current.moduleId, current.at);
    grip = null;
    current = null;
  },

  /** The browser took the pointer away, so leave the module where it was. */
  cancel(pointer: MovePointer): void {
    if (grip?.pointer.pointerId !== pointer.pointerId) return;
    grip = null;
    current = null;
  },

  /** Where to draw a module: under the pointer while dragged, else where it sits. */
  positionOf(module: Placed): Cell {
    return current?.moduleId === module.id ? current.at : module.position;
  },
};

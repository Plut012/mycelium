/** Lifting a module off the wall and bolting it somewhere else. No looks. */

import { modules, updateModulePosition } from '$lib/store/rack.svelte.js';
import { CELL, isFree, type Cell, type Placed, type Size } from './grid.js';
import { view } from './view.svelte.js';

/** The parts of a pointer event that matter here. */
export interface MovePointer {
  pointerId: number;
  pointerType?: string;
  clientX: number;
  clientY: number;
}

export interface Move {
  moduleId: string;
  /** Where the hand is holding it, in parts of a cell. */
  hand: Cell;
  /** The cell it would land on if dropped now. */
  at: Cell;
  size: Size;
  /** False while another module is in the way. */
  valid: boolean;
}

/** A finger has to rest this long, in ms, to lift a module. A quicker slide moves the view. */
const HOLD = 320;
/** How far a finger may drift while it rests, and a mouse before it lifts. In pixels. */
const DRIFT = 8;
const TUG = 4;

let grip: { pointer: MovePointer; from: Cell; moduleId: string } | null = null;
let hold: ReturnType<typeof setTimeout> | undefined;
let current = $state.raw<Move | null>(null);

function lift(): void {
  const module = modules.value.find((m) => m.id === grip?.moduleId);
  if (!grip || !module) return;
  const { position, size } = module;
  current = { moduleId: module.id, hand: { ...position }, at: { ...position }, size, valid: true };
}

function letGo(): void {
  clearTimeout(hold);
  grip = null;
  current = null;
}

export const moving = {
  /** The module in the hand, if any. */
  get current() { return current; },

  /** A mouse picks a module up as soon as it tugs; a finger has to hold it first. */
  press(pointer: MovePointer, moduleId: string): void {
    const module = modules.value.find((m) => m.id === moduleId);
    if (!module) return;
    letGo();
    grip = { pointer, moduleId, from: { ...module.position } };
    if (pointer.pointerType === 'touch') hold = setTimeout(lift, HOLD);
  },

  move(pointer: MovePointer): void {
    if (grip?.pointer.pointerId !== pointer.pointerId) return;
    const dx = pointer.clientX - grip.pointer.clientX;
    const dy = pointer.clientY - grip.pointer.clientY;
    if (!current) {
      const touch = grip.pointer.pointerType === 'touch';
      if (Math.hypot(dx, dy) < (touch ? DRIFT : TUG)) return;
      if (touch) return letGo(); // it was a slide
      lift();
      if (!current) return;
    }
    const { moduleId, size } = current;
    const step = CELL * view.zoom;
    const hand = { x: grip.from.x + dx / step, y: grip.from.y + dy / step };
    const at = { x: Math.round(hand.x), y: Math.round(hand.y) };
    current = { moduleId, hand, at, size, valid: isFree(at, size, modules.value, moduleId) };
  },

  /** Let go. It returns to where it was if something is in the way. */
  drop(pointer: MovePointer): void {
    if (grip?.pointer.pointerId !== pointer.pointerId) return;
    if (current?.valid) updateModulePosition(current.moduleId, current.at);
    letGo();
  },

  /** The browser took the pointer away, so leave the module where it was. */
  cancel(pointer: MovePointer): void {
    if (grip?.pointer.pointerId === pointer.pointerId) letGo();
  },

  /** Where to draw a module: in the hand while it's held, else where it's bolted. */
  positionOf(module: Placed): Cell {
    return current?.moduleId === module.id ? current.hand : module.position;
  },
};

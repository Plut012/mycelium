/**
 * What a press turns into: a tap, or carrying something. A mouse carries as soon as
 * it tugs. So does a finger on a jack or in a drawer, but on the wall a finger that
 * slides is moving the view, and it has to rest first to take hold. No looks.
 */

import type { Point } from './cable.js';
import { moving } from './moving.svelte.js';
import { patching } from './patching.svelte.js';
import { edgePull, view } from './view.svelte.js';

/** A mouse or finger, in pixels from the wall's top left corner. */
export interface Pointer extends Point {
  id: number;
  touch: boolean;
}

export interface Grab {
  /** Take hold of it. `at` is where it was pressed. */
  take?: (at: Point) => void;
  tap?: () => void;
  /** Whether a finger has to rest before it takes hold. */
  waits?: boolean;
}

/** How long a finger rests to take hold, in ms. */
const REST = 320;
/** How far a press may drift and still be a tap, in pixels. */
const DRIFT = 8;
const TUG = 4;
/** How long something is held at the edge before the wall slides along, in seconds. */
const LINGER = 0.25;

let press: { pointer: Pointer; grab: Grab; carrying: boolean } | null = null;
let rest: ReturnType<typeof setTimeout> | undefined;
let lingered = 0;

function carry(at: Point): void {
  patching.moveTo(at);
  moving.moveTo(at);
}

function take(): void {
  clearTimeout(rest);
  if (!press?.grab.take) return;
  press.carrying = true;
  lingered = 0;
  press.grab.take(press.pointer);
}

export const pressing = {
  /** Whether a hand is carrying something, so the view stays put. */
  get carrying() { return !!press?.carrying; },

  /** Returns false if another hand is already busy. */
  start(pointer: Pointer, grab: Grab): boolean {
    if (press?.carrying && press.pointer.id !== pointer.id) return false;
    clearTimeout(rest);
    press = { pointer, grab, carrying: false };
    if (pointer.touch && grab.waits) rest = setTimeout(() => { take(); carry(pointer); }, REST);
    return true;
  },

  move(pointer: Pointer): void {
    if (press?.pointer.id !== pointer.id) return;
    if (!press.carrying) {
      const travel = Math.hypot(pointer.x - press.pointer.x, pointer.y - press.pointer.y);
      if (travel < (pointer.touch ? DRIFT : TUG)) return;
      if (!press.grab.take || (pointer.touch && press.grab.waits)) return pressing.cancel(pointer.id); // it was a slide
      take();
    }
    carry(pointer);
  },

  end(pointer: Pointer): void {
    if (press?.pointer.id !== pointer.id) return;
    const { carrying, grab } = press;
    clearTimeout(rest);
    press = null;
    if (!carrying) return grab.tap?.();
    carry(pointer);
    if (moving.current) moving.letGo();
    else if (patching.held) patching.letGo();
  },

  /** The browser took the pointer away, so nothing comes of it. */
  cancel(pointerId: number): void {
    if (press?.pointer.id !== pointerId) return;
    clearTimeout(rest);
    if (press.carrying) {
      moving.cancel();
      patching.cancel();
    }
    press = null;
  },

  /** While something is carried near an edge, slide the wall along. Call it every frame. */
  slide(at: Point, seconds: number): void {
    const pull = edgePull(at);
    lingered = pull.x || pull.y ? lingered + seconds : 0;
    if (lingered > LINGER && (moving.current || patching.held)) view.slide({ x: pull.x * seconds, y: pull.y * seconds });
  },
};

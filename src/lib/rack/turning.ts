/** Turning a knob by dragging up and down. */

/** How far to drag for a full sweep, in screen pixels, whatever the rack's zoom. */
export const SWEEP = 200;

/** The parts of a pointer event that matter here. */
export interface TurnPointer {
  pointerId: number;
  pointerType: string;
  clientY: number;
  movementY: number;
}

/** One knob's drag. A new press takes over, so a lost release can't jam the knob. */
export class Turn {
  private held: { id: number; from: number; y: number; travel: number } | null = null;

  start(pointer: TurnPointer, value: number): void {
    this.held = { id: pointer.pointerId, from: value, y: pointer.clientY, travel: 0 };
  }

  /** The value after this move, or null if this pointer isn't turning the knob. */
  move(pointer: TurnPointer, min: number, max: number, sweep = SWEEP): number | null {
    const { held } = this;
    if (held?.id !== pointer.pointerId) return null;
    // A locked mouse only reports movement; for a finger, browsers disagree about
    // the units of movementY, so go by where it is
    held.travel += pointer.pointerType === 'mouse' ? pointer.movementY : pointer.clientY - held.y;
    held.y = pointer.clientY;
    const value = held.from - (held.travel * (max - min)) / sweep;
    return Math.max(min, Math.min(max, value));
  }

  /** Returns true if this pointer was the one turning the knob. */
  end(pointer: TurnPointer): boolean {
    if (this.held?.id !== pointer.pointerId) return false;
    this.held = null;
    return true;
  }
}

const ARROWS: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 };

/** Where a key turns something to, from 0 at one end to 1 at the other. Null if it isn't a turning key. */
export function keyTurn(key: string, from: number, step: number): number | null {
  if (key === 'Home') return 0;
  if (key === 'End') return 1;
  return key in ARROWS ? Math.max(0, Math.min(1, from + ARROWS[key] * step)) : null;
}

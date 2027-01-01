import { drawers } from './drawers.svelte.js';
import { history } from './history.svelte.js';
import { moving } from './moving.svelte.js';
import { patching } from './patching.svelte.js';
import { view } from './view.svelte.js';
import type { Cell } from './grid.js';

export interface KeyPress {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  /** Set once an instrument or a control has used this key. */
  defaultPrevented: boolean;
}

/** What the keyboard is on, if it is one of these. */
export interface Focus {
  /** A text field, or an instrument that fills the screen. Its keys are its own. */
  own?: boolean;
  machine?: string;
  cable?: string;
}

const ARROWS: Record<string, Cell> = {
  ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
};

/**
 * Keys that act on the whole wall. Returns true if the key was used. None of them
 * is a letter, digit or sign on its own, as those play notes.
 */
export function pressRackKey(e: KeyPress, { own, machine, cable }: Focus): boolean {
  if (own || e.defaultPrevented || e.altKey) return false;
  const busy = !!(moving.current || patching.held);

  if (e.ctrlKey || e.metaKey) {
    const key = e.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return false;
    // With something in the hand there's nothing finished to undo yet
    if (!busy) {
      if (e.shiftKey || key === 'y') history.redo();
      else history.undo();
    }
    return true;
  }

  if (e.key === 'Escape') {
    if (moving.current) moving.cancel();
    else if (patching.held) patching.cancel();
    else if (patching.tray) patching.closeTray();
    else if (drawers.open) drawers.close();
    else return false;
    return true;
  }
  if (e.key === 'Delete' || e.key === 'Backspace') {
    if (patching.held?.pulled) patching.letGo();
    else if (cable) patching.unplug(cable);
    else if (machine && !busy) moving.putAway(machine);
    else return false;
    return true;
  }
  if (busy) return false;
  if (machine && ARROWS[e.key]) moving.nudge(machine, ARROWS[e.key]);
  else if (machine && e.key === 'Enter') view.lookAt(machine);
  else if (cable && (e.key === 'Enter' || e.key === ' ')) patching.offer({ cable });
  else if (e.key === 'Home') view.wholeWall();
  else return false;
  return true;
}

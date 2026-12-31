import { patching } from './patching.svelte.js';

export interface KeyPress {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  /** Set once an instrument has played this key. */
  defaultPrevented: boolean;
}

/**
 * Keys that act on the whole rack. Returns true if the key was used.
 * `typing` is true while a text field has focus.
 */
export function pressRackKey(e: KeyPress, typing: boolean): boolean {
  if (typing || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return false;

  if ((e.key === 'Delete' || e.key === 'Backspace') && patching.selected) {
    patching.removeSelected();
    return true;
  }
  if (e.key === 'Escape' && (patching.pending || patching.selected)) {
    patching.cancel();
    patching.select(null);
    return true;
  }
  return false;
}

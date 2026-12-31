/**
 * What the save, load and new-rack dialog does: which view is open, what it
 * lists, what it is waiting for and what went wrong. No looks.
 */

import {
  deleteSave,
  hasUnsavedChanges,
  listSaves,
  loadRack,
  newRack,
  rackId,
  saveRack,
} from '$lib/store/rack.svelte.js';

export interface SaveEntry {
  id: string;
  name: string;
  /** 0 for saves made before dates were kept. */
  savedAt: number;
}

export type SavesView = 'save' | 'load' | 'new';

let view = $state<SavesView | null>(null);
let list = $state<SaveEntry[]>([]);
let deleting = $state<string | null>(null);
let busy = $state(false);
let error = $state<string | null>(null);

/** One thing at a time, so a double click can't save twice. */
async function attempt(failure: string, action: () => Promise<void>): Promise<void> {
  if (busy) return;
  busy = true;
  error = null;
  try {
    await action();
  } catch (e) {
    console.warn(failure, e);
    error = failure;
  } finally {
    busy = false;
  }
}

export const saves = {
  /** Which view is open, or null when the dialog is closed. */
  get view() { return view; },
  /** Every save, newest first. */
  get list() { return list; },
  /** The save that "Save" would overwrite, or null if this rack has none. */
  get current() { return list.find((s) => s.id === rackId.value) ?? null; },
  /** The save waiting for its deletion to be confirmed. */
  get deleting() { return deleting; },
  get busy() { return busy; },
  get error() { return error; },

  async open(next: 'save' | 'load'): Promise<void> {
    await attempt("Couldn't read your saves.", async () => {
      view = next;
      deleting = null;
      list = await listSaves();
    });
  },

  close(): void {
    if (!busy) view = null;
  },

  async save(name: string, asNew = false): Promise<void> {
    const trimmed = name.trim();
    if (!trimmed) return;
    await attempt("Couldn't save. This browser may be out of space.", async () => {
      await saveRack(trimmed, asNew);
      view = null;
    });
  },

  async load(id: string): Promise<void> {
    await attempt("Couldn't open that save.", async () => {
      await loadRack(id);
      view = null;
    });
  },

  /** Ask before deleting a save, or pass null to keep it after all. */
  askDelete(id: string | null): void {
    deleting = id;
  },

  async confirmDelete(): Promise<void> {
    const id = deleting;
    if (!id) return;
    await attempt("Couldn't delete that save.", async () => {
      await deleteSave(id);
      deleting = null;
      list = await listSaves();
    });
  },

  /** Start an empty rack, asking first if that would lose something. */
  startNew(): void {
    if (hasUnsavedChanges()) {
      error = null;
      view = 'new';
    } else {
      newRack();
    }
  },

  confirmNew(): void {
    newRack();
    view = null;
  },
};

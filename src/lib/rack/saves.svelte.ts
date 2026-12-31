/**
 * What the save and load dialog does: which view is open, what it lists, what it
 * is waiting for and what went wrong. It also asks before anything replaces a
 * rack with unsaved changes. No looks.
 */

import {
  deleteSave,
  hasUnsavedChanges,
  listSaves,
  loadRack,
  loadStarter,
  newRack,
  rackId,
  saveRack,
} from '$lib/store/rack.svelte.js';
import type { Starter } from '$lib/starters/types.js';
import { view as rackView } from './view.svelte.js';

export interface SaveEntry {
  id: string;
  name: string;
  /** 0 for saves made before dates were kept. */
  savedAt: number;
}

export type SavesView = 'save' | 'load' | 'replace';

/** What would take the current rack's place. */
interface Replacement {
  /** Null for an empty rack. */
  name: string | null;
  open: () => void | Promise<void>;
}

let view = $state<SavesView | null>(null);
let list = $state<SaveEntry[]>([]);
let replacement = $state.raw<Replacement | null>(null);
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

async function replace(next: Replacement): Promise<void> {
  await attempt(`Couldn't open “${next.name}”.`, async () => {
    await next.open();
    rackView.showAll(); // the last rack may have left it zoomed out
    view = null;
  });
}

/** Replace the rack, asking first if that would lose something. */
async function offer(next: Replacement): Promise<void> {
  if (!hasUnsavedChanges()) return replace(next);
  error = null;
  replacement = next;
  view = 'replace';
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
  /** What is waiting to replace a rack with unsaved changes. */
  get replacement() { return replacement; },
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
    const name = list.find((s) => s.id === id)?.name ?? 'save';
    await offer({ name, open: () => loadRack(id) });
  },

  async openStarter(starter: Starter): Promise<void> {
    await offer({ name: starter.name, open: () => loadStarter(starter) });
  },

  async startNew(): Promise<void> {
    await offer({ name: null, open: newRack });
  },

  /** Go ahead, and lose the unsaved changes. */
  async confirmReplace(): Promise<void> {
    if (replacement) await replace(replacement);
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
};

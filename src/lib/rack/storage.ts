/**
 * Where walls are kept in this browser. IndexedDB holds them all, by id. A draft in
 * localStorage holds what a tab hasn't put there yet: it's written at once, so a
 * change made just before the tab closes isn't lost. Anything here can fail, in a
 * private window or on a full disk, and then it throws or returns false.
 */

import type { RackState } from '$lib/engine/Rack.js';

const DB_NAME = 'mycelium';
const DB_VERSION = 1;
const STORE_NAME = 'racks';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE_NAME, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Run one transaction, and resolve once it is safely stored. */
async function run<T>(
  mode: IDBTransactionMode,
  ask: (store: IDBObjectStore, answer: (value: T) => void) => void,
): Promise<T> {
  const db = await openDB();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, mode);
      let result: T;
      ask(tx.objectStore(STORE_NAME), (value) => { result = value; });
      tx.oncomplete = () => resolve(result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

/** What matters about a wall, whenever it was saved. */
const contents = ({ name, theme, modules, connections }: RackState) => JSON.stringify([name, theme, modules, connections]);

/**
 * Keep a wall. `base` is when the copy it grew from was saved, if it had been.
 * False if it has been changed elsewhere since, such as in another tab; that copy is
 * left alone. Looking and writing are one transaction, so two tabs can't both win.
 */
export function putWall(state: RackState, base: number | undefined): Promise<boolean> {
  return run('readwrite', (store, answer) => {
    const before = store.get(state.id) as IDBRequest<RackState | undefined>;
    before.onsuccess = () => {
      const there = before.result;
      const ours = !there || there.savedAt === base || contents(there) === contents(state);
      if (ours) store.put(state);
      answer(ours);
    };
  });
}

export function getWall(id: string): Promise<RackState | undefined> {
  return run('readonly', (store, answer) => {
    const req = store.get(id);
    req.onsuccess = () => answer(req.result);
  });
}

export function getWalls(): Promise<RackState[]> {
  return run('readonly', (store, answer) => {
    const req = store.getAll();
    req.onsuccess = () => answer(req.result);
  });
}

export async function removeWall(id: string): Promise<void> {
  await run('readwrite', (store) => { store.delete(id); });
}

// ── Drafts ────────────────────────────────────────────────────────────────────

export interface Draft {
  state: RackState;
  base: number | undefined;
}

const DRAFT = 'mycelium-draft-';
const TAB = 'mycelium-tab-';

/** Write a draft at once. False if there's no room or it isn't allowed. */
export function putDraft(key: string, draft: Draft): boolean {
  try {
    localStorage.setItem(DRAFT + key, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function dropDraft(key: string): void {
  try {
    localStorage.removeItem(DRAFT + key);
  } catch {
    // There was none
  }
}

/** Say that this page is open, so others leave its drafts to it. */
export function claimDrafts(key: string): void {
  void navigator.locks?.request(TAB + key, () => new Promise(() => {}));
}

/** Drafts left by pages that have gone. Browsers only tell on https and localhost; elsewhere it's all of them. */
export async function leftDrafts(): Promise<[key: string, draft: Draft][]> {
  const open = new Set((await navigator.locks?.query().catch(() => null))?.held?.map((l) => l.name));
  try {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith(DRAFT))
      .map((k) => k.slice(DRAFT.length))
      .filter((key) => !open.has(TAB + key.split('.')[0]))
      .flatMap((key): [string, Draft][] => {
        try {
          const draft = JSON.parse(localStorage.getItem(DRAFT + key)!) as Draft;
          return draft.state?.id ? [[key, draft]] : [];
        } catch {
          return [];
        }
      });
  } catch {
    return [];
  }
}

// ── Which wall was open ───────────────────────────────────────────────────────

const LAST = 'mycelium-wall';

/** The wall this tab had open, or else the last one any tab did. */
export function lastWall(): string | null {
  try {
    return sessionStorage.getItem(LAST) ?? localStorage.getItem(LAST);
  } catch {
    return null;
  }
}

/** Null for one that isn't kept yet. */
export function rememberWall(id: string | null): void {
  try {
    for (const storage of [sessionStorage, localStorage]) {
      if (id) storage.setItem(LAST, id);
      else storage.removeItem(LAST);
    }
  } catch {
    // It opens an empty wall next time, and the rest are in the menu
  }
}

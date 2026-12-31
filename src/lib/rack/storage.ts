/** Saved racks in the browser's IndexedDB, keyed by rack id. */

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

/** Run one request, and resolve once it is safely stored. */
async function run<T>(
  mode: IDBTransactionMode,
  ask: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDB();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, mode);
      const req = ask(tx.objectStore(STORE_NAME));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function putSave(state: RackState): Promise<void> {
  await run('readwrite', (store) => store.put(state));
}

export function getSave(id: string): Promise<RackState | undefined> {
  return run<RackState | undefined>('readonly', (store) => store.get(id));
}

export function getAllSaves(): Promise<RackState[]> {
  return run<RackState[]>('readonly', (store) => store.getAll());
}

export async function removeSave(id: string): Promise<void> {
  await run('readwrite', (store) => store.delete(id));
}

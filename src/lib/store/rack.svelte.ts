/**
 * Rack store — the single source of truth for UI state.
 *
 * Wraps the Rack class from the engine layer and exposes reactive state
 * via Svelte 5 runes. The Rack handles audio graph management; this store
 * handles UI reactivity, and what saving, opening and starting anew mean.
 */

import { newId } from '$lib/engine/id.js';
import { Rack } from '$lib/engine/Rack.js';
import { moduleRegistry } from '$lib/modules/registry.js';
import { getAllSaves, getSave, putSave, removeSave } from '$lib/rack/storage.js';
import { setTheme } from '$lib/store/theme.js';
import { themes } from '$lib/themes/index.js';
import type { ModuleInstance, Connection, PortRef, RackState } from '$lib/engine/Rack.js';

// ── Audio context ─────────────────────────────────────────────────────────────

let audioContext: AudioContext | null = null;
let rack: Rack | null = null;

export function initAudio(): void {
  if (audioContext) {
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }
    return;
  }
  audioContext = new AudioContext();
  rack = new Rack(audioContext);
  rack.theme = rackState.themeId; // a theme picked before audio started
  rack.name = rackState.name;
  rackState.id = rack.id;
}

export function getAudioState(): 'uninitialized' | 'suspended' | 'running' | 'closed' {
  if (!audioContext) return 'uninitialized';
  return audioContext.state as 'suspended' | 'running' | 'closed';
}

export async function toggleAudio(): Promise<void> {
  if (!audioContext) {
    initAudio();
    return;
  }
  if (audioContext.state === 'running') {
    await audioContext.suspend();
  } else if (audioContext.state === 'suspended') {
    await audioContext.resume();
  }
}

// ── Reactive state ────────────────────────────────────────────────────────────

const UNTITLED = 'Untitled Rack';

// Svelte 5 doesn't allow exporting reassigned $state. Use an object wrapper.
const rackState = $state({
  modules: [] as ModuleInstance[],
  connections: [] as Connection[],
  id: '',
  name: UNTITLED,
  themeId: 'ancient-forest',
});

// Export readonly accessors
export const modules = {
  get value() { return rackState.modules; }
};
export const connections = {
  get value() { return rackState.connections; }
};
/** Identifies the open rack. A save with this id is the one Save overwrites. */
export const rackId = {
  get value() { return rackState.id; }
};
export const rackName = {
  get value() { return rackState.name; }
};
export const activeThemeId = {
  get value() { return rackState.themeId; }
};

function syncFromRack(): void {
  if (!rack) return;
  rackState.modules = [...rack.modules.values()];
  rackState.connections = [...rack.connections];
  rackState.id = rack.id;
  rackState.name = rack.name;
  rackState.themeId = rack.theme;
}

// ── Module management ─────────────────────────────────────────────────────────

export function addModule(typeId: string, position: { x: number; y: number }): ModuleInstance | null {
  if (!rack) {
    initAudio();
  }
  if (!rack) return null;

  const entry = moduleRegistry.get(typeId);
  if (!entry) {
    console.warn(`Unknown module type: "${typeId}"`);
    return null;
  }

  const engine = entry.createEngine();
  const instance = rack.addModule(engine, entry.manifest, position);
  syncFromRack();
  return instance;
}

export function removeModule(id: string): void {
  if (!rack) return;
  rack.removeModule(id);
  syncFromRack();
}

export function updateModulePosition(id: string, position: { x: number; y: number }): void {
  if (!rack) return;
  const instance = rack.modules.get(id);
  if (!instance) return;
  instance.position = { ...position };
  rackState.modules = [...rack.modules.values()];
}

export function updateParameter(moduleId: string, paramId: string, value: number | string): void {
  if (!rack) return;
  const instance = rack.modules.get(moduleId);
  if (!instance) return;
  instance.engine.setParameter(paramId, value);
}

// ── Connection management ─────────────────────────────────────────────────────

export function connectPorts(from: PortRef, to: PortRef): Connection | null {
  if (!rack) return null;
  try {
    const conn = rack.connect(from, to);
    syncFromRack();
    return conn;
  } catch (e) {
    console.warn('Connection failed:', e);
    return null;
  }
}

export function disconnectPorts(connectionId: string): void {
  if (!rack) return;
  rack.disconnect(connectionId);
  syncFromRack();
}

// ── Derived helpers ───────────────────────────────────────────────────────────

export function getConnectedPorts(moduleId: string): Set<string> {
  const portIds = new Set<string>();
  for (const conn of rackState.connections) {
    if (conn.from.moduleId === moduleId) portIds.add(conn.from.portId);
    if (conn.to.moduleId === moduleId) portIds.add(conn.to.portId);
  }
  return portIds;
}

// ── Persistence ───────────────────────────────────────────────────────────────

/** What a save would hold, apart from its name, id and theme. */
function contents({ modules, connections }: RackState): string {
  return JSON.stringify([modules, connections]);
}

/** Contents when the rack was last saved or opened. */
let kept: string | null = null;

/** Whether the rack holds anything that opening another would lose. */
export function hasUnsavedChanges(): boolean {
  if (!rack || rack.modules.size === 0) return false;
  return contents(rack.serialize()) !== kept;
}

/** Save under a name, over this rack's earlier save if there is one. */
export async function saveRack(name: string, asNew = false): Promise<void> {
  if (!rack) initAudio();
  if (!rack) return;
  const state: RackState = { ...rack.serialize(), name, savedAt: Date.now() };
  if (asNew) state.id = newId();
  await putSave(state);
  rack.id = state.id;
  rack.name = name;
  kept = contents(state);
  syncFromRack();
}

export async function deleteSave(id: string): Promise<void> {
  await removeSave(id);
}

/** Every save, newest first. Older ones have no date, so theirs is 0. */
export async function listSaves(): Promise<{ id: string; name: string; savedAt: number }[]> {
  const all = await getAllSaves();
  return all
    .map(({ id, name, savedAt = 0 }) => ({ id, name, savedAt }))
    .sort((a, b) => b.savedAt - a.savedAt);
}

/** Start an empty rack. Its new id keeps it from overwriting an earlier save. */
export function newRack(name = UNTITLED): void {
  kept = null;
  rackState.name = name;
  if (!rack) return;
  clear(rack);
  rack.id = newId();
  rack.name = name;
  syncFromRack();
}

function clear(target: Rack): void {
  for (const id of [...target.modules.keys()]) target.removeModule(id);
}

/** Replace the current rack with a saved or shared one. */
function restore(state: RackState): void {
  if (!audioContext) initAudio();
  if (!rack) return;

  clear(rack);
  rack.id = state.id;
  rack.name = state.name;
  if (themes.some((t) => t.id === state.theme)) {
    rack.theme = state.theme;
    setTheme(state.theme);
  }

  for (const saved of state.modules) {
    const entry = moduleRegistry.get(saved.type);
    if (!entry) {
      console.warn(`Unknown module type in rack: "${saved.type}" — skipping`);
      continue;
    }
    const engine = entry.createEngine();
    rack.addModule(engine, entry.manifest, saved.position, saved.id);
    for (const [paramId, value] of Object.entries(saved.parameters)) {
      engine.setParameter(paramId, value);
    }
  }

  for (const saved of state.connections) {
    try {
      rack.connect(saved.from, saved.to);
    } catch (e) {
      console.warn('Could not restore connection:', saved, e);
    }
  }

  kept = contents(rack.serialize());
  syncFromRack();
}

export async function loadRack(id: string): Promise<void> {
  const state = await getSave(id);
  if (!state) throw new Error(`No saved rack with id "${id}"`);
  restore(state);
}

export async function getRackURL(): Promise<string> {
  if (!rack) return '';
  return rack.toURL();
}

export async function loadFromURL(hash: string): Promise<void> {
  try {
    // A link is a copy. With its own id it can't overwrite the save it came from.
    restore({ ...(await Rack.fromURLHash(hash)), id: newId() });
  } catch (e) {
    console.warn('Failed to load rack from URL:', e);
  }
}

export function setRackTheme(themeId: string): void {
  rackState.themeId = themeId;
  if (rack) rack.theme = themeId;
}

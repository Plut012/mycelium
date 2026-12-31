/**
 * Rack store — the single source of truth for UI state.
 *
 * Wraps the Rack class from the engine layer and exposes reactive state
 * via Svelte 5 runes. The Rack handles audio graph management; this store
 * handles UI reactivity, and what saving, opening and starting anew mean.
 */

import { newId } from '$lib/engine/id.js';
import { arrange } from '$lib/engine/layout.js';
import { Rack } from '$lib/engine/Rack.js';
import { archivedModules } from '$lib/modules/archived.js';
import { moduleRegistry } from '$lib/modules/registry.js';
import { notice } from '$lib/rack/notice.svelte.js';
import { getAllSaves, getSave, putSave, removeSave } from '$lib/rack/storage.js';
import { setTheme } from '$lib/store/theme.js';
import { themes } from '$lib/themes/index.js';
import type { Starter } from '$lib/starters/types.js';
import type { ModuleInstance, Connection, PortRef, RackState } from '$lib/engine/Rack.js';

// ── Audio context ─────────────────────────────────────────────────────────────

let audioContext: AudioContext | null = null;
let rack: Rack | null = null;

function initAudio(): void {
  if (audioContext) {
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }
    return;
  }
  const context = new AudioContext();
  audioContext = context;
  context.onstatechange = () => { rackState.audio = context.state; };
  rackState.audio = context.state;
  rack = new Rack(audioContext);
  rack.theme = rackState.themeId; // a theme picked before audio started
  rack.name = rackState.name;
  rackState.id = rack.id;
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
  audio: 'uninitialized' as AudioContextState | 'uninitialized',
  modules: [] as ModuleInstance[],
  connections: [] as Connection[],
  id: '',
  name: UNTITLED,
  themeId: 'ancient-forest',
});

// Export readonly accessors
export const audioState = {
  get value() { return rackState.audio; }
};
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

/** Move every module so signal reads left to right. */
export function arrangeRack(): void {
  if (!rack) return;
  const { modules, connections } = rack;
  const typeOf = ({ moduleId, portId }: PortRef) => {
    const { inputs, outputs } = modules.get(moduleId)!.manifest;
    return [...inputs, ...outputs].find((p) => p.id === portId)?.type;
  };
  const positions = arrange(
    [...modules.values()].map(({ id, size, manifest }) => ({ id, size, category: manifest.category })),
    connections.map(({ from, to }) => ({
      from: from.moduleId,
      to: to.moduleId,
      // Sound plugged into a control input is modulation too
      kind: typeOf(to) === 'control' ? 'control' : typeOf(from) ?? 'audio',
    })),
  );
  for (const [id, position] of positions) modules.get(id)!.position = position;
  syncFromRack();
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
export function newRack(): void {
  kept = null;
  rackState.name = UNTITLED;
  if (!rack) return;
  clear(rack);
  rack.id = newId();
  rack.name = UNTITLED;
  syncFromRack();
}

function clear(target: Rack): void {
  notice.dismiss(); // it was about the old rack
  for (const id of [...target.modules.keys()]) target.removeModule(id);
}

/** Replace the current rack with a saved or shared one. */
function restore(state: RackState): void {
  if (!audioContext) initAudio();
  if (!rack) return;

  clear(rack);
  const gone = state.modules.filter((m) => !moduleRegistry.has(m.type)).map((m) => m.type);
  // Saving over the original would lose the parts that can't be opened
  rack.id = gone.length ? newId() : state.id;
  rack.name = state.name;
  if (themes.some((t) => t.id === state.theme)) {
    rack.theme = state.theme;
    setTheme(state.theme);
  }

  for (const saved of state.modules) {
    const entry = moduleRegistry.get(saved.type);
    if (!entry) continue;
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

  if (gone.length) {
    const names = [...new Set(gone)].map((type) => archivedModules[type] ?? type).join(', ');
    notice.say({
      text: `“${state.name}” uses modules that are no longer here: ${names}. The rest is open. Saving makes a copy and leaves the original alone.`,
      stays: true,
    });
  }
}

/** Replace the current rack with a starter, ready to play. */
export function loadStarter(starter: Starter): void {
  initAudio();
  const ids = new Map(starter.modules.map((m) => [m.key ?? m.type, newId()]));
  const port = (end: { key: string; port: string }) => ({ moduleId: ids.get(end.key)!, portId: end.port });
  restore({
    id: newId(),
    name: starter.name,
    theme: rackState.themeId,
    modules: starter.modules.map(({ type, key = type, params = {} }) => ({
      id: ids.get(key)!, type, position: { x: 0, y: 0 }, size: { w: 0, h: 0 }, parameters: params,
    })),
    connections: starter.connections.map(({ from, to }) => ({ id: newId(), from: port(from), to: port(to) })),
  });
  arrangeRack();
  kept = contents(rack!.serialize()); // nothing to lose until it's changed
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
  setTheme(themeId);
  rackState.themeId = themeId;
  if (rack) rack.theme = themeId;
}

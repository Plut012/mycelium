/**
 * Rack store: the single source of truth for what is on the wall.
 *
 * Wraps the Rack class from the engine layer and exposes reactive state via
 * Svelte 5 runes. Every change goes through here, and is told to whoever asked
 * with `onRackChange`: undo and autosave both live on that.
 */

import { get } from 'svelte/store';
import { newId } from '$lib/engine/id.js';
import { arrange } from '$lib/engine/layout.js';
import { Rack } from '$lib/engine/Rack.js';
import type { ParamValue } from '$lib/engine/Parameter.js';
import type { ModuleInstance, Connection, Patch, PortRef, RackState } from '$lib/engine/Rack.js';
import { archivedModules, joinAcross } from '$lib/modules/archived.js';
import { moduleRegistry } from '$lib/modules/registry.js';
import { asToday } from '$lib/modules/renamed.js';
import { isFree, nearestFree, type Cell } from '$lib/rack/grid.js';
import { activeTheme, rememberTheme, setTheme } from '$lib/store/theme.js';
import type { Starter } from '$lib/starters/types.js';

// ── Audio context ─────────────────────────────────────────────────────────────

let audioContext: AudioContext | null = null;
let rack: Rack | null = null;

function initAudio(): Rack {
  if (rack) return rack;
  const context = new AudioContext();
  audioContext = context;
  context.onstatechange = () => { rackState.audio = context.state; };
  rackState.audio = context.state;
  rack = new Rack(context);
  rack.onParameter = (moduleId, name, value) => tell({ kind: 'turned', moduleId, name, value });
  return rack;
}

/** The mains switch: every machine on the wall, on or off. */
export async function switchMains(on: boolean): Promise<void> {
  if (on) {
    initAudio();
    if (audioContext!.state === 'suspended') await audioContext!.resume();
  } else await audioContext?.suspend();
}

// ── Reactive state ────────────────────────────────────────────────────────────

// Svelte 5 doesn't allow exporting reassigned $state. Use an object wrapper.
const rackState = $state({
  audio: 'uninitialized' as AudioContextState | 'uninitialized',
  modules: [] as ModuleInstance[],
  connections: [] as Connection[],
  name: 'Wall',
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
export const rackName = {
  get value() { return rackState.name; }
};

// ── Telling others ────────────────────────────────────────────────────────────

export type RackChange =
  /** Someone turned a control. */
  | { kind: 'turned'; moduleId: string; name: string; value: ParamValue }
  /** Something was added, removed, moved or plugged. */
  | { kind: 'changed' }
  /** `bringBack` put an earlier patch back. */
  | { kind: 'restored' }
  /** The wall's name or its board. */
  | { kind: 'labelled' }
  /** Another wall took this one's place. */
  | { kind: 'opened' };

const listeners = new Set<(change: RackChange) => void>();

/** Be told after every change. Returns what stops it. */
export function onRackChange(listener: (change: RackChange) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

let quiet = false;
function tell(change: RackChange): void {
  if (!quiet) for (const listener of listeners) listener(change);
}

let depth = 0;
let changed = false;

/** Several changes that count as one, for whoever is told and for undo. */
export function together<T>(act: () => T): T {
  depth++;
  try {
    return act();
  } finally {
    if (--depth === 0 && changed) {
      changed = false;
      tell({ kind: 'changed' });
    }
  }
}

function syncFromRack(): void {
  if (!rack) return;
  rackState.modules = [...rack.modules.values()];
  rackState.connections = [...rack.connections];
}

/** Make a change to the rack, and tell of it. */
function change<T>(act: (rack: Rack) => T): T {
  return together(() => {
    const result = act(initAudio());
    syncFromRack();
    changed = true;
    return result;
  });
}

// ── Modules ───────────────────────────────────────────────────────────────────

export function addModule(typeId: string, position: Cell): ModuleInstance | null {
  const entry = moduleRegistry.get(typeId);
  if (!entry) return null;
  if (!rack) void switchMains(true); // the first machine on a bare wall is switched on
  return change((rack) => rack.addModule(entry.createEngine(), entry.manifest, position));
}

export function removeModule(id: string): void {
  if (rack?.modules.has(id)) change((rack) => rack.removeModule(id));
}

export function updateModulePosition(id: string, position: Cell): void {
  const instance = rack?.modules.get(id);
  if (!instance || (instance.position.x === position.x && instance.position.y === position.y)) return;
  change((rack) => {
    instance.position = { ...position };
    // Its cables come off their pegs, and hang from where it is now
    for (const c of rack.connections) if (c.from.moduleId === id || c.to.moduleId === id) delete c.pegs;
  });
}

/** Move every module so signal reads left to right, and dress the cables. */
export function arrangeRack(): void {
  if (rack?.modules.size) change(tidyUp);
}

function tidyUp({ modules, connections }: Rack): void {
  const typeOf = ({ moduleId, portId }: PortRef) => {
    const { inputs, outputs } = modules.get(moduleId)!.manifest;
    return [...inputs, ...outputs].find((p) => p.id === portId)?.type;
  };
  const { places, pegs } = arrange(
    [...modules.values()].map(({ id, size, manifest }) => ({ id, size, category: manifest.category })),
    connections.map((cable) => ({
      cable,
      from: cable.from.moduleId,
      to: cable.to.moduleId,
      // Sound plugged into a control input is modulation too
      kind: typeOf(cable.to) === 'control' ? 'control' as const : typeOf(cable.from) ?? 'audio' as const,
    })),
  );
  for (const [id, position] of places) modules.get(id)!.position = position;
  for (const c of connections) delete c.pegs;
  for (const [{ cable }, over] of pegs) cable.pegs = over;
}

// ── Cables ────────────────────────────────────────────────────────────────────

/** Plug a cable in. `canConnect` in rack/joining.ts says whether it should be. */
export function connectPorts(from: PortRef, to: PortRef, as: Partial<Pick<Connection, 'id' | 'colour'>> = {}): Connection {
  return change((rack) => rack.connect(from, to, as));
}

export function disconnectPorts(connectionId: string): void {
  if (rack?.connections.some((c) => c.id === connectionId)) change((rack) => rack.disconnect(connectionId));
}

/**
 * A plug in someone's hand carries no signal. The cable is still part of the
 * patch until they let go of it somewhere, so nothing is told of this.
 */
export function holdCable(connectionId: string, held: boolean): void {
  rack?.hold(connectionId, held);
}

/** The colour the next new cable gets. */
export const nextColour = () => rack?.nextColour() ?? 0;

/** A module's ports that have a cable in them, and the colour of the newest. */
export function getPlugs(moduleId: string): Map<string, number> {
  const plugs = new Map<string, number>();
  for (const { from, to, colour } of rackState.connections) {
    if (from.moduleId === moduleId) plugs.set(from.portId, colour);
    if (to.moduleId === moduleId) plugs.set(to.portId, colour);
  }
  return plugs;
}

// ── The whole patch ───────────────────────────────────────────────────────────

/** A copy of what is on the wall, as undo keeps it. */
export function patchNow(): Patch {
  return rack?.serialize() ?? { modules: [], connections: [] };
}

/** Put an earlier patch back. What is the same in both isn't touched. */
export function bringBack(patch: Patch): void {
  become(patch);
  tell({ kind: 'restored' });
}

function become(patch: Patch): void {
  quiet = true;
  try {
    initAudio().become(patch, (type) => {
      const entry = moduleRegistry.get(type);
      return entry && { engine: entry.createEngine(), manifest: entry.manifest };
    });
  } finally {
    quiet = false;
    syncFromRack();
  }
}

/** Everything a save or a link holds. */
export function rackNow(id: string): RackState {
  return { version: 4, id, name: rackState.name, theme: get(activeTheme).id, ...patchNow() };
}

/** An empty wall. */
export function clearRack(name: string): void {
  if (rack?.modules.size) become({ modules: [], connections: [] });
  rackState.name = name;
  tell({ kind: 'opened' });
}

/**
 * Open a saved or shared rack in place of this one. Returns the names of modules
 * it used that are no longer here; the rest opens without them.
 */
export function openRack(saved: RackState): string[] {
  const state = asToday(saved);
  become({ modules: [], connections: [] }); // machines with the same ids start afresh too
  const gone = state.modules.filter((m) => !moduleRegistry.has(m.type)).map((m) => archivedModules[m.type]?.name ?? m.type);
  become({ modules: state.modules, connections: joinAcross(state) });
  // Modules had other sizes before version 4, so those positions could overlap now
  if (state.version !== 4) tidyUp(rack!);
  else makeRoom(rack!, state.modules);
  syncFromRack();
  rackState.name = state.name;
  setTheme(state.theme);
  tell({ kind: 'opened' });
  return [...new Set(gone)];
}

/** Machines that have another size since they were saved step aside for what's there. */
function makeRoom({ modules, connections }: Rack, saved: RackState['modules']): void {
  const sizes = new Map(saved.map((m) => [m.id, m.size]));
  const changed = (m: ModuleInstance) => m.size.w !== sizes.get(m.id)?.w || m.size.h !== sizes.get(m.id)?.h;
  const all = [...modules.values()];
  const settled = all.filter((m) => !changed(m));
  for (const machine of all.filter(changed)) {
    if (!isFree(machine.position, machine.size, settled)) {
      machine.position = nearestFree(machine.position, machine.size, settled);
      for (const c of connections) if (c.from.moduleId === machine.id || c.to.moduleId === machine.id) delete c.pegs;
    }
    settled.push(machine);
  }
}

/** A starter as a rack to open. With no version it is arranged as it opens. */
export function rackOf(starter: Starter): RackState {
  const ids = new Map(starter.modules.map((m) => [m.key ?? m.type, newId()]));
  const port = (end: { key: string; port: string }) => ({ moduleId: ids.get(end.key)!, portId: end.port });
  return {
    id: newId(),
    name: starter.name,
    theme: get(activeTheme).id,
    modules: starter.modules.map(({ type, key = type, params = {} }) => ({
      id: ids.get(key)!, type, position: { x: 0, y: 0 }, size: { w: 0, h: 0 }, parameters: params,
    })),
    connections: starter.connections.map(({ from, to }) => ({ id: newId(), from: port(from), to: port(to) })),
  };
}

// ── Name and board ────────────────────────────────────────────────────────────

export function renameRack(name: string): void {
  if (name === rackState.name) return;
  rackState.name = name;
  tell({ kind: 'labelled' });
}

export function setRackTheme(themeId: string): void {
  setTheme(themeId);
  rememberTheme(themeId);
  tell({ kind: 'labelled' });
}

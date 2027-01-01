/**
 * Patching: which port is waiting for its other end, which cable is chosen,
 * and where every port is. Knows nothing about how any of it looks.
 */

import { SvelteMap } from 'svelte/reactivity';
import { connectPorts, connections, disconnectPorts, modules } from '$lib/store/rack.svelte.js';
import type { ModuleEngine } from '$lib/engine/Module.js';
import type { PortDirection } from '$lib/engine/Port.js';
import type { Connection, PortRef } from '$lib/engine/Rack.js';
import type { Point } from './cable.js';

export type { Point };

export interface Patching {
  /** The port waiting for its other end. */
  readonly pending: PortRef | null;
  /** The chosen connection's id. */
  readonly selected: string | null;
  /** Start a cable, finish it, or switch to this port if it can't finish it. */
  pressPort(port: PortRef): void;
  /** Drop the waiting cable. */
  cancel(): void;
  select(connectionId: string | null): void;
  removeSelected(): void;
  /** Reported by whatever draws the ports, whenever one may have moved. */
  setPortPosition(port: PortRef, at: Point): void;
  /** Where a cable starts and stops, or null until both ports have been drawn. */
  ends(connection: Pick<Connection, 'from' | 'to'>): { from: Point; to: Point } | null;
}

const positions = new SvelteMap<string, Point>();
let selectedId = $state<string | null>(null);
// The engine tells a module from its replacement: reopening a save reuses its ids
let waiting = $state.raw<{ port: PortRef; engine: ModuleEngine } | null>(null);

const key = (port: PortRef) => `${port.moduleId}::${port.portId}`;
const find = (moduleId: string) => modules.value.find((m) => m.id === moduleId);

function directionOf(port: PortRef): PortDirection | null {
  const manifest = find(port.moduleId)?.manifest;
  if (manifest?.outputs.some((p) => p.id === port.portId)) return 'output';
  if (manifest?.inputs.some((p) => p.id === port.portId)) return 'input';
  return null;
}

function wait(port: PortRef): void {
  waiting = { port: { ...port }, engine: find(port.moduleId)!.engine };
}

export const patching: Patching = {
  get pending() {
    if (!waiting || find(waiting.port.moduleId)?.engine !== waiting.engine) return null;
    return waiting.port;
  },

  get selected() {
    return connections.value.some((c) => c.id === selectedId) ? selectedId : null;
  },

  pressPort(port) {
    const direction = directionOf(port);
    if (!direction) return;
    selectedId = null;

    const start = patching.pending;
    if (!start) {
      wait(port);
    } else if (key(start) === key(port)) {
      waiting = null;
    } else if (start.moduleId === port.moduleId || directionOf(start) === direction) {
      wait(port);
    } else {
      waiting = null;
      if (direction === 'input') connectPorts(start, { ...port });
      else connectPorts({ ...port }, start);
    }
  },

  cancel() {
    waiting = null;
  },

  select(connectionId) {
    selectedId = connectionId;
    if (connectionId) waiting = null;
  },

  removeSelected() {
    const id = patching.selected;
    selectedId = null;
    if (id) disconnectPorts(id);
  },

  setPortPosition(port, at) {
    const known = positions.get(key(port));
    if (known && Math.hypot(known.x - at.x, known.y - at.y) < 0.1) return;
    if (!known) {
      // A new port is a good moment to forget those of removed modules
      const present = new Set(modules.value.map((m) => m.id));
      for (const k of [...positions.keys()]) {
        if (!present.has(k.split('::')[0])) positions.delete(k);
      }
    }
    positions.set(key(port), { x: at.x, y: at.y });
  },

  ends(connection) {
    const from = positions.get(key(connection.from));
    const to = positions.get(key(connection.to));
    return from && to ? { from, to } : null;
  },
};

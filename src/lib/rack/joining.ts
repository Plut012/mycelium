/** What fits what: which jacks a cable can join, and which machines can go where. */

import { connections, connectPorts, disconnectPorts, modules, together } from '$lib/store/rack.svelte.js';
import type { ModuleManifest } from '$lib/engine/Module.js';
import type { PortDefinition } from '$lib/engine/Port.js';
import type { Connection, PortRef } from '$lib/engine/Rack.js';
import { everyMachine } from './drawers.svelte.js';

export function portOf({ moduleId, portId }: PortRef): PortDefinition | undefined {
  const manifest = modules.value.find((m) => m.id === moduleId)?.manifest;
  return manifest && [...manifest.outputs, ...manifest.inputs].find((p) => p.id === portId);
}

/** What a jack is called, such as "Halo in". */
export function nameOf(port: PortRef): string {
  const machine = modules.value.find((m) => m.id === port.moduleId)?.manifest.name;
  return `${machine} ${portOf(port)?.name.replace(/^Audio | CV$/, '').toLowerCase()}`;
}

/** Whether a cable can go from an output to an input: same kind, two machines, and not there already. */
export function canConnect(from: PortRef, to: PortRef): boolean {
  const out = portOf(from);
  const into = portOf(to);
  return out?.direction === 'output' && into?.direction === 'input' && out.type === into.type &&
    from.moduleId !== to.moduleId &&
    !connections.value.some((c) =>
      c.from.moduleId === from.moduleId && c.from.portId === from.portId &&
      c.to.moduleId === to.moduleId && c.to.portId === to.portId);
}

/** The jack on a machine that a cable from `port` would use. One with the same name is likelier. */
export function jackFor(port: PortDefinition, { inputs, outputs }: ModuleManifest): PortDefinition | undefined {
  const fitting = (port.direction === 'output' ? inputs : outputs).filter((p) => p.type === port.type);
  return fitting.find((p) => p.name === port.name) ?? fitting[0];
}

/** Machines a cable from this jack could go to. */
export function fits(port: PortRef): string[] {
  const end = portOf(port);
  return end ? everyMachine().filter((m) => jackFor(end, m)).map((m) => m.id) : [];
}

/** The jacks a cable would use to pass through a machine, if it can. */
export function wayThrough({ from, to }: Connection, machine: ModuleManifest): { in: string; out: string } | null {
  const out = portOf(from);
  const into = portOf(to);
  if (!out || !into || out.type !== into.type) return null;
  const way = { in: jackFor(out, machine)?.id, out: jackFor(into, machine)?.id };
  return way.in && way.out ? { in: way.in, out: way.out } : null;
}

/** Machines that could go in the middle of a cable. */
export function fitsWithin(connectionId: string): string[] {
  const cable = connections.value.find((c) => c.id === connectionId);
  return cable ? everyMachine().filter((m) => wayThrough(cable, m)).map((m) => m.id) : [];
}

/**
 * How a machine on the wall would sit in a cable. One that already passes that
 * kind of signal stays as it's wired.
 */
export function wayInto(cable: Connection, moduleId: string): { in: string; out: string } | null {
  const machine = modules.value.find((m) => m.id === moduleId)?.manifest;
  const type = portOf(cable.from)?.type;
  const wired = connections.value.some((c) =>
    (c.from.moduleId === moduleId && portOf(c.from)?.type === type) ||
    (c.to.moduleId === moduleId && portOf(c.to)?.type === type));
  return machine && !wired ? wayThrough(cable, machine) : null;
}

/** Wire a machine into the middle of a cable. False if it doesn't fit, and then nothing changes. */
export function insertInto(connectionId: string, moduleId: string): boolean {
  const cable = connections.value.find((c) => c.id === connectionId);
  const way = cable && wayInto(cable, moduleId);
  if (!way) return false;
  const { from, to, colour } = cable;
  together(() => {
    disconnectPorts(connectionId);
    connectPorts(from, { moduleId, portId: way.in }, { id: connectionId, colour }); // the same cable, moved
    connectPorts({ moduleId, portId: way.out }, to);
  });
  return true;
}

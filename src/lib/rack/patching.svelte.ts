/**
 * Patching: the cable in the hand, which jack would take it, what it does when
 * it's let go, and where every jack is. Knows nothing about how any of it looks.
 *
 * A cable is either dragged, and let go where the hand lifts, or picked up with a
 * click and put down with another. Both are the same cable in the same hand.
 */

import { SvelteMap } from 'svelte/reactivity';
import { newId } from '$lib/engine/id.js';
import type { ModuleEngine } from '$lib/engine/Module.js';
import type { Connection, ModuleInstance, PortRef } from '$lib/engine/Rack.js';
import {
  addModule, connectPorts, connections, disconnectPorts, holdCable, modules, nextColour, onRackChange, together,
} from '$lib/store/rack.svelte.js';
import { nearestCable, partAt, type Point, type Span } from './cable.js';
import { drawers } from './drawers.svelte.js';
import { CELL, isFree, nearestFree } from './grid.js';
import { history } from './history.svelte.js';
import { canConnect, fits, fitsWithin, insertInto, jackFor, nameOf, portOf } from './joining.js';
import { moduleRegistry } from '$lib/modules/registry.js';
import { view } from './view.svelte.js';

export type { Point };

/** A cable someone has hold of. */
export interface Held {
  /** The connection it is, or will be. */
  id: string;
  /** The jacks it's plugged into. The end that isn't is in the hand; with both, its slack is. */
  from?: PortRef;
  to?: PortRef;
  colour: number;
  /** Whether it was pulled out of a jack, and so goes back there if nothing comes of it. */
  pulled: boolean;
  /** Dragged, or carried from one click to the next. */
  by: 'drag' | 'click';
}

/** A cable and where it runs. */
export interface Hung extends Span {
  id: string;
  colour: number;
}

/** How a jack answers the cable in the hand. */
export type Answer = 'ready' | 'caught' | 'quiet';

/** What fits at the end of a cable, or in the middle of one. */
export interface Tray {
  types: string[];
  /** Where it was let go, in rack coordinates. */
  at: Point;
  port?: PortRef;
  cable?: string;
  /** The colour of the cable that waits for it. */
  colour: number;
}

/** A jack takes a plug from this far away, in screen pixels, and never less than this on the wall. */
const CATCH = 34;
const CATCH_WALL = 30;
/** How far above a peg's hole a cable lies, and how wide it is, in rack pixels. */
const PEG_TOP = 12;
const CABLE_WIDTH = 13;

const positions = new SvelteMap<string, Point>();
// The engine tells a machine from its replacement: opening a wall can reuse ids
let held = $state.raw<(Held & { engine: ModuleEngine }) | null>(null);
/** The hand, in pixels from the wall's top left corner. */
let hand = $state.raw<Point>({ x: 0, y: 0 });
let tray = $state.raw<Tray | null>(null);
let falling = $state.raw<Hung[]>([]);
let shown = $state(true);
let under = $state<string | null>(null);

const key = (port: PortRef) => `${port.moduleId}::${port.portId}`;
const find = (moduleId: string): ModuleInstance | undefined => modules.value.find((m) => m.id === moduleId);
const cableAt = (id: string) => connections.value.find((c) => c.id === id);

/** Where it lies over its pegs. Cables that share one lie side by side on it. */
function pegsOf({ pegs }: Connection, index: number): Point[] | undefined {
  if (!pegs) return undefined;
  const shares = (c: Connection) => c.pegs?.some((a) => pegs.some((b) => a.x === b.x && a.y === b.y));
  const aside = connections.value.slice(0, index).filter(shares).length * CABLE_WIDTH;
  return pegs.map(({ x, y }) => ({ x: x * CELL - aside, y: y * CELL - PEG_TOP - aside }));
}

/** Where a cable runs, once both its jacks have been drawn. */
function hang(connection: Connection, index: number): Hung | null {
  const from = positions.get(key(connection.from));
  const to = positions.get(key(connection.to));
  return from && to ? { id: connection.id, colour: connection.colour, from, to, over: pegsOf(connection, index) } : null;
}

const all = $derived(connections.value.flatMap((c, i) => hang(c, i) ?? []));

const current = $derived.by((): Held | null => {
  const end = held?.from ?? held?.to;
  if (!held || !end || find(end.moduleId)?.engine !== held.engine) return null;
  return held.pulled && !cableAt(held.id) ? null : held;
});

/** Whether the cable in the hand can go here. Back where it came from counts. */
function takes(port: PortRef, cable: Held | null = current): boolean {
  if (!cable || (cable.from && cable.to)) return false;
  const from = cable.from ?? port;
  const to = cable.to ?? port;
  const was = cable.pulled && cableAt(cable.id);
  return (was && key(was.from) === key(from) && key(was.to) === key(to)) || canConnect(from, to);
}

/**
 * The jack that would take the plug if it were let go now: the nearest in reach, or
 * the likeliest on the machine under the hand.
 */
const caught = $derived.by((): PortRef | null => {
  if (!current || (current.from && current.to) || current.by === 'click' || patching.atDrawers) return null;
  const at = view.toRack(hand);
  const end = portOf((current.from ?? current.to)!)!;
  const was = current.pulled && cableAt(current.id);
  const origin = was && (current.from ? was.to : was.from).moduleId;
  let best: PortRef | null = null;
  let nearest = Math.max(CATCH_WALL, CATCH / view.zoom);
  let under: PortRef | null = null;
  for (const { id: moduleId, manifest, position, size } of modules.value) {
    const jacks = (end.direction === 'output' ? manifest.inputs : manifest.outputs)
      .filter((p) => takes({ moduleId, portId: p.id }));
    for (const { id: portId } of jacks) {
      const p = positions.get(key({ moduleId, portId }));
      const distance = p ? Math.hypot(p.x - at.x, p.y - at.y) : Infinity;
      if (distance < nearest) [nearest, best] = [distance, { moduleId, portId }];
    }
    // A plug pulled out and let go over the same machine was meant to come out
    const over = moduleId !== origin && !isFree({ x: at.x / CELL, y: at.y / CELL }, { w: 0, h: 0 }, [{ id: moduleId, position, size }]);
    const likely = over && (jacks.find((p) => p.name === end.name) ?? jacks[0]);
    if (likely) under = { moduleId, portId: likely.id };
  }
  return best ?? under;
});

function take(cable: Held): void {
  const engine = find((cable.from ?? cable.to)!.moduleId)?.engine;
  if (!engine) return;
  tray = null;
  drawers.close();
  shown = true; // nobody plugs in a cable they can't see
  held = { ...cable, engine };
}

/** Let it out of the hand without anything coming of it. */
function putBack(): void {
  if (held?.pulled) holdCable(held.id, false);
  held = null;
}

function drop(span: Span, colour: number): void {
  if (shown) falling = [...falling, { ...span, id: newId(), colour }];
}

/** The wall's cables as last told, so one that comes off can be seen to fall, whatever took it. */
let before: Connection[] = [];
let letGoOf: (Span & { id: string }) | null = null;
onRackChange(({ kind }) => {
  if (kind === 'turned' || kind === 'labelled') return;
  if (kind === 'opened') falling = [];
  else for (const cable of before) {
    const span = letGoOf?.id === cable.id ? letGoOf : hang(cable, 0);
    if (span && !cableAt(cable.id)) drop(span, cable.colour);
  }
  before = connections.value;
});

/** Where the cable in the hand runs. */
function heldSpan(): Span | null {
  if (!current) return null;
  const at = view.toRack(hand);
  const from = current.from ? positions.get(key(current.from)) : at;
  const to = current.to ? positions.get(key(current.to)) : at;
  return from && to ? { from, to, ...(current.from && current.to && { over: [at] }) } : null;
}

function unplug(id: string): void {
  const cable = cableAt(id);
  if (!cable) return;
  const text = `Unplugged ${nameOf(cable.from)} from ${nameOf(cable.to)}.`;
  disconnectPorts(id);
  history.offer(text);
}

export const patching = {
  /** The cable in the hand, if any. */
  get held() { return current; },
  /** Where the hand is, in rack coordinates. */
  get hand(): Point { return view.toRack(hand); },
  get caught() { return caught; },
  get tray() { return tray; },
  /** Whether cables are drawn. */
  get shown() { return shown; },
  set shown(show: boolean) { shown = show; },

  /** Every cable that hangs on the wall, and where. The one in the hand isn't among them. */
  get cables(): Hung[] {
    return current?.pulled ? all.filter((c) => c.id !== current!.id) : all;
  },
  /** Cables on their way to the floor. */
  get falling() { return falling; },
  landed(id: string): void { falling = falling.filter((c) => c.id !== id); },

  get atDrawers(): boolean {
    return current?.by === 'drag' && drawers.isAt(hand, view.height, false);
  },

  /** What letting go would do. */
  get saying(): string {
    if (!current || current.by === 'click') return '';
    if (patching.atDrawers) return current.pulled ? 'Unplug' : 'Put away';
    if (current.from && current.to) return '';
    if (caught) return nameOf(caught);
    return current.pulled ? 'Unplug' : 'See what fits';
  },

  /** How a jack answers the cable in the hand. Undefined when there's nothing to answer. */
  answer(port: PortRef): Answer | undefined {
    if (!current || (current.from && current.to)) return undefined;
    if (key(port) === key((current.from ?? current.to)!)) return undefined;
    if (caught && key(caught) === key(port)) return 'caught';
    return takes(port) ? 'ready' : 'quiet';
  },

  /** The cable near enough to a point on the screen to be meant, or null. */
  cableNear(at: Point, reach: number): string | null {
    return shown ? nearestCable(patching.cables, view.toRack(at), reach / view.zoom) : null;
  },

  /** The cable a mouse is over, and would take hold of. */
  get under() { return current ? null : under; },
  hover(at: Point | null, reach = 0): void { under = at && patching.cableNear(at, reach); },

  // ── Taking hold ───────────────────────────────────────────────────────────

  /** Start a cable here, or pull out the newest one if this input has any. */
  takeFrom(port: PortRef, by: Held['by'] = 'drag'): void {
    const direction = portOf(port)?.direction;
    if (!direction) return;
    const newest = direction === 'input' && connections.value.findLast((c) => key(c.to) === key(port));
    if (newest) patching.pull(newest.id, 'to', by);
    else take({ id: newId(), [direction === 'input' ? 'to' : 'from']: { ...port }, colour: nextColour(), pulled: false, by });
  },

  /** Pull one plug of a cable out, or lift it by its slack. */
  pull(id: string, part: 'from' | 'to' | 'middle', by: Held['by'] = 'drag'): void {
    const cable = cableAt(id);
    if (!cable) return;
    const { from, to, colour } = cable;
    take({ id, colour, pulled: true, by, ...(part !== 'from' && { from }), ...(part !== 'to' && { to }) });
    if (part !== 'middle') holdCable(id, true);
  },

  /** Take hold of a cable wherever the hand is on it. */
  takeCable(id: string, at: Point): void {
    const cable = all.find((c) => c.id === id);
    if (cable) patching.pull(id, partAt(cable, view.toRack(at)));
  },

  /** The hand is here now, in pixels from the wall's top left corner. */
  moveTo(at: Point): void { hand = at; },

  // ── Letting go ────────────────────────────────────────────────────────────

  /** Plug the cable in the hand in here. False if it doesn't fit. */
  plugInto(port: PortRef): boolean {
    const cable = current;
    if (!cable || !takes(port)) return false;
    const from = cable.from ?? { ...port };
    const to = cable.to ?? { ...port };
    const was = cable.pulled && cableAt(cable.id);
    putBack();
    if (was && key(was.from) === key(from) && key(was.to) === key(to)) return true;
    together(() => {
      if (was) disconnectPorts(was.id);
      connectPorts(from, to, { id: cable.id, colour: cable.colour });
    });
    return true;
  },

  /** Let go of the cable wherever the hand is. */
  letGo(): void {
    const cable = current;
    const span = heldSpan();
    if (!cable) return putBack();
    if (caught) return void patching.plugInto(caught);
    const away = patching.atDrawers;
    putBack();
    if (cable.from && cable.to && !away) return; // its slack falls back
    if (cable.pulled) {
      letGoOf = span && { id: cable.id, ...span };
      unplug(cable.id);
      letGoOf = null;
      return;
    }
    const port = (cable.from ?? cable.to)!;
    const types = away ? [] : fits(port);
    if (types.length) tray = { types, at: view.toRack(hand), port, colour: cable.colour };
    else if (span) drop(span, cable.colour);
  },

  /** Think better of it: a pulled plug goes back, and a new cable is gone. */
  cancel(): void {
    const span = heldSpan();
    if (current && !current.pulled && span) drop(span, current.colour);
    putBack();
  },

  /** A click on a jack: take a cable from it, or put the one in the hand there. */
  clickJack(port: PortRef): void {
    if (!current) patching.takeFrom(port, 'click');
    else if (key(port) === key((current.from ?? current.to)!)) patching.cancel();
    else patching.plugInto(port);
  },

  unplug,

  // ── What fits ─────────────────────────────────────────────────────────────

  /** Offer the machines that fit here: at the end of a cable from a jack, or within a cable. */
  offer(where: { port: PortRef } | { cable: string }): void {
    putBack();
    if ('port' in where) {
      const at = positions.get(key(where.port));
      const types = fits(where.port);
      if (at && types.length) tray = { types, at: { x: at.x, y: at.y + CELL }, port: where.port, colour: nextColour() };
    } else {
      const span = all.find((c) => c.id === where.cable);
      const types = fitsWithin(where.cable);
      if (span && types.length) tray = { types, at: { x: (span.from.x + span.to.x) / 2, y: (span.from.y + span.to.y) / 2 }, cable: where.cable, colour: span.colour };
    }
  },

  /** Hang a machine from the tray where the cable was let go, and plug it in. Returns its id. */
  choose(type: string): string | null {
    const manifest = moduleRegistry.get(type)?.manifest;
    const end = tray?.port && portOf(tray.port);
    if (!tray || !manifest) return null;
    const { at, port, cable, colour } = tray;
    const size = { w: manifest.gridWidth ?? 3, h: manifest.gridHeight ?? 4 };
    // Its jack goes where the plug is: in at the bottom left, out at the bottom right
    const side = cable ? size.w / 2 : end?.direction === 'output' ? 0.7 : size.w - 0.7;
    const wanted = { x: at.x / CELL - side, y: at.y / CELL - size.h + 0.5 };
    tray = null;
    return together(() => {
      const added = addModule(type, nearestFree(wanted, size, modules.value, { gap: 1 }));
      if (!added) return null;
      if (cable) insertInto(cable, added.id);
      else if (port && end) {
        const there = { moduleId: added.id, portId: jackFor(end, manifest)!.id };
        if (end.direction === 'output') connectPorts(port, there, { colour });
        else connectPorts(there, port, { colour });
      }
      view.reveal(added.id);
      return added.id;
    });
  },

  closeTray(): void {
    const from = tray?.port && positions.get(key(tray.port));
    if (tray && from) {
      const out = portOf(tray.port!)?.direction === 'output';
      drop(out ? { from, to: tray.at } : { from: tray.at, to: from }, tray.colour);
    }
    tray = null;
  },

  // ── Where jacks are ───────────────────────────────────────────────────────

  /** Reported by whatever draws the jacks, whenever one may have moved. */
  setPortPosition(port: PortRef, at: Point): void {
    const known = positions.get(key(port));
    if (known && Math.hypot(known.x - at.x, known.y - at.y) < 0.1) return;
    if (!known) {
      // A new one is a good moment to forget those of machines that are gone
      const present = new Set(modules.value.map((m) => m.id));
      for (const k of [...positions.keys()]) if (!present.has(k.split('::')[0])) positions.delete(k);
    }
    positions.set(key(port), { x: at.x, y: at.y });
  },
  /** Whether signal leaves by this jack. */
  leaves: (port: PortRef): boolean => portOf(port)?.direction === 'output',
  positionOf(port: PortRef): Point | undefined { return positions.get(key(port)); },
};

import { newId } from "./id.js";
import type { Cell } from "$lib/rack/grid.js";
import type { ModuleEngine, ModuleManifest } from "./Module.js";
import type { ParamValue } from "./Parameter.js";
import type { SporeListener } from "./Port.js";

// ── Types ─────────────────────────────────────────────────────────────────

export interface ModuleInstance {
  id: string;
  type: string;
  engine: ModuleEngine;
  /** Grid coordinates (column, row) — not pixels */
  position: { x: number; y: number };
  /** Size in grid units */
  size: { w: number; h: number };
  manifest: ModuleManifest;
}

export interface PortRef {
  moduleId: string;
  portId: string;
}

export interface Connection {
  id: string;
  from: PortRef;
  to: PortRef;
  /** Which of the cable colours it has, from 0. */
  colour: number;
  /** Pegs it lies over, where Tidy dressed it. Moving either machine takes it off them. */
  pegs?: Cell[];
}

/** What's on a wall: everything undo brings back. */
export type Patch = Pick<RackState, "modules" | "connections">;

/** How many colours cables come in. A theme gives each one, as `--cable-0` and on. */
export const CABLE_COLOURS = 4;

export interface RackState {
  /**
   * 4: positions suit today's module sizes. Racks from before are tidied as they
   * open. Cables keep their colour from 3 on. Absent on the oldest saves.
   */
  version?: 2 | 3 | 4;
  id: string;
  name: string;
  /** When it was saved, in ms since 1970. Absent on older saves and in links. */
  savedAt?: number;
  /** An instrument nobody has changed yet. It isn't kept once another wall is opened. */
  untouched?: boolean;
  modules: {
    id: string;
    type: string;
    position: { x: number; y: number };
    size: { w: number; h: number };
    parameters: Record<string, ParamValue>;
  }[];
  connections: {
    id: string;
    from: PortRef;
    to: PortRef;
    colour?: number;
    pegs?: Cell[];
  }[];
  theme: string;
}

// ── Rack ──────────────────────────────────────────────────────────────────

/**
 * The Rack manages the full module graph.
 *
 * It keeps two parallel structures in sync:
 *   - modules / connections  — UI/serialization state
 *   - Web Audio API graph     — actual signal routing
 */
export class Rack {
  readonly audioContext: AudioContext;

  modules = new Map<string, ModuleInstance>();
  connections: Connection[] = [];

  constructor(audioContext?: AudioContext) {
    this.audioContext = audioContext ?? new AudioContext();
  }

  /** Told whenever a control on any module is turned. */
  onParameter: ((moduleId: string, name: string, value: ParamValue) => void) | null = null;

  // ── Module management ───────────────────────────────────────────────────

  /**
   * Add a module to the rack. The manifest's registry entry must be passed
   * by the caller (the store or UI layer knows the registry; the Rack doesn't).
   */
  addModule(
    engine: ModuleEngine,
    manifest: ModuleManifest,
    position: Cell,
    id?: string,
    parameters: Record<string, ParamValue> = {},
  ): ModuleInstance {
    const instanceId = id ?? newId();
    engine.initParameters(manifest.parameters);
    engine.create(this.audioContext);
    for (const [name, value] of Object.entries(parameters)) engine.setParameter(name, value);
    engine.onParameter = (name, value) => this.onParameter?.(instanceId, name, value);

    const instance: ModuleInstance = {
      id: instanceId,
      type: manifest.id,
      engine,
      position,
      size: { w: manifest.gridWidth ?? 3, h: manifest.gridHeight ?? 4 },
      manifest,
    };

    this.modules.set(instanceId, instance);
    return instance;
  }

  removeModule(id: string): void {
    const instance = this.modules.get(id);
    if (!instance) return;

    // Tear down all connections involving this module first
    const affected = this.connections.filter(
      (c) => c.from.moduleId === id || c.to.moduleId === id
    );
    for (const conn of affected) {
      this.disconnect(conn.id);
    }

    instance.engine.destroy();
    this.modules.delete(id);
  }

  // ── Connection management ───────────────────────────────────────────────

  /** Active spore listeners keyed by connection id, for cleanup on disconnect. */
  private sporeCleanup = new Map<string, () => void>();

  /** Keeps an id, colour and pegs it is given, unless another cable has that id. */
  connect(
    from: PortRef,
    to: PortRef,
    { id, colour = this.nextColour(), pegs }: Partial<Pick<Connection, "id" | "colour" | "pegs">> = {},
  ): Connection {
    const srcModule = this.modules.get(from.moduleId);
    const dstModule = this.modules.get(to.moduleId);

    if (!srcModule) throw new Error(`Source module "${from.moduleId}" not found`);
    if (!dstModule) throw new Error(`Destination module "${to.moduleId}" not found`);

    // Prevent duplicate connections
    const existing = this.connections.find(
      (c) =>
        c.from.moduleId === from.moduleId &&
        c.from.portId === from.portId &&
        c.to.moduleId === to.moduleId &&
        c.to.portId === to.portId
    );
    if (existing) return existing;

    const connection: Connection = {
      id: id && !this.connections.some((c) => c.id === id) ? id : newId(),
      from: { ...from },
      to: { ...to },
      colour: Math.abs(Math.trunc(colour)) % CABLE_COLOURS || 0,
      ...(pegs && { pegs }),
    };
    this.join(connection);
    this.connections.push(connection);
    return connection;
  }

  /** Let signal through a cable. */
  private join({ id, from, to }: Connection): void {
    const srcModule = this.modules.get(from.moduleId)!;
    const dstModule = this.modules.get(to.moduleId)!;
    const srcPort = srcModule.manifest.outputs.find((p) => p.id === from.portId);

    if (srcPort?.type === "spore") {
      // Spore connections: wire up callback from source to destination
      // The destination module receives spore data via its onSpore handler.
      // We forward the source's emitSpore to the destination's onSpore.
      const listener: SporeListener = (data) => {
        // Forward spore data — destination module's engine receives it
        const listeners = (dstModule.engine as any).sporeListeners?.get(to.portId);
        if (listeners) {
          for (const fn of listeners) fn(data);
        }
      };
      const unsub = srcModule.engine.onSpore(from.portId, listener);
      this.sporeCleanup.set(id, unsub);
    } else {
      // Audio/control connections: wire through Web Audio API
      srcModule.engine.connect(dstModule.engine, from.portId, to.portId);
    }
  }

  /** The colour fewest cables have, so neighbours are easy to tell apart. */
  nextColour(): number {
    const used = new Array<number>(CABLE_COLOURS).fill(0);
    for (const c of this.connections) used[c.colour]++;
    return used.indexOf(Math.min(...used));
  }

  disconnect(connectionId: string): void {
    const idx = this.connections.findIndex((c) => c.id === connectionId);
    if (idx === -1) return;
    this.part(this.connections[idx]);
    this.connections.splice(idx, 1);
  }

  /** A cable whose plug is in someone's hand carries nothing, until it's put back. */
  hold(connectionId: string, held: boolean): void {
    const conn = this.connections.find((c) => c.id === connectionId);
    if (!conn) return;
    this.part(conn);
    if (!held) this.join(conn);
  }

  /** Stop signal through a cable. */
  private part(conn: Connection): void {
    // Clean up spore subscription if applicable
    const cleanup = this.sporeCleanup.get(conn.id);
    if (cleanup) {
      cleanup();
      this.sporeCleanup.delete(conn.id);
      // The note-off can't arrive any more
      this.modules.get(conn.to.moduleId)?.engine.releaseInput(conn.to.portId);
    } else {
      // Audio/control: disconnect Web Audio nodes
      const srcModule = this.modules.get(conn.from.moduleId);
      const dstModule = this.modules.get(conn.to.moduleId);
      if (srcModule && dstModule) {
        srcModule.engine.disconnect(dstModule.engine, conn.from.portId, conn.to.portId);
      }
    }
  }

  // ── Becoming another patch ──────────────────────────────────────────────

  /**
   * Change only what differs, so whatever stays keeps sounding. Modules are
   * matched by id, and `make` builds those that are missing; if it can't, that
   * module is left out.
   */
  become(
    { modules, connections }: Patch,
    make: (type: string) => { engine: ModuleEngine; manifest: ModuleManifest } | undefined,
  ): void {
    const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
    const cables = new Map(connections.map((c) => [c.id, c]));
    for (const c of [...this.connections]) {
      const next = cables.get(c.id);
      if (!next || !same([c.from, c.to], [next.from, next.to])) this.disconnect(c.id);
    }
    const types = new Map(modules.map((m) => [m.id, m.type]));
    for (const { id, type } of [...this.modules.values()]) {
      if (types.get(id) !== type) this.removeModule(id);
    }

    for (const { id, type, position, parameters } of modules) {
      const there = this.modules.get(id);
      if (there) {
        if (!same(there.position, position)) there.position = { ...position };
        for (const [name, value] of Object.entries(parameters)) {
          if (there.engine.getParameter(name) !== value) there.engine.setParameter(name, value);
        }
      } else {
        const made = make(type);
        if (made) this.addModule(made.engine, made.manifest, { ...position }, id, parameters);
      }
    }
    for (const { id, from, to, colour, pegs } of connections) {
      const there = this.connections.find((c) => c.id === id);
      if (!there) {
        try {
          this.connect(from, to, { id, colour, pegs });
        } catch (e) {
          console.warn("Could not restore connection:", from, to, e);
        }
      } else if (!same(there.pegs, pegs)) {
        // A new object, so whatever draws it can tell
        const { pegs: _, ...rest } = there;
        this.connections[this.connections.indexOf(there)] = { ...rest, ...(pegs && { pegs }) };
      }
    }

    // The newest cable in a jack is the last in the list, so order matters
    const place = new Map([...modules, ...connections].map(({ id }, i) => [id, i]));
    const inOrder = (a: { id: string }, b: { id: string }) => (place.get(a.id) ?? Infinity) - (place.get(b.id) ?? Infinity) || 0;
    this.modules = new Map([...this.modules.values()].sort(inOrder).map((m) => [m.id, m]));
    this.connections.sort(inOrder);
  }

  // ── Serialization ───────────────────────────────────────────────────────

  /** A copy of everything on the wall. */
  serialize(): Patch {
    return {
      modules: [...this.modules.values()].map(({ id, type, position, size, engine }) => ({
        id, type, position: { ...position }, size: { ...size }, parameters: engine.getParameters(),
      })),
      connections: this.connections.map(({ id, from, to, colour, pegs }) => ({
        id, from: { ...from }, to: { ...to }, colour, ...(pegs && { pegs: pegs.map((p) => ({ ...p })) }),
      })),
    };
  }
}

import type { PortDefinition, SporePayload, SporeListener } from "./Port.js";
import type { ParameterDefinition, ParamValue } from "./Parameter.js";
import { SvelteMap } from "svelte/reactivity";

export type ModuleCategory =
  | "source"
  | "filter"
  | "effect"
  | "modulation"
  | "utility"
  | "output";

/** The drawers machines are kept in, named for what you want to do. */
export type Drawer = "play" | "voices" | "shape" | "dirt" | "space" | "movement" | "listen";

export interface ModuleManifest {
  id: string;
  name: string;
  /** What it is in a patch. Tidy goes by this. */
  category: ModuleCategory;
  /** Where to find it when it isn't on the wall. */
  drawer: Drawer;
  description: string;
  inputs: PortDefinition[];
  outputs: PortDefinition[];
  parameters: ParameterDefinition[];
  /** Module width in grid units (default 3) */
  gridWidth?: number;
  /** Module height in grid units (default 4) */
  gridHeight?: number;
}

/**
 * Base class for all module audio engines.
 *
 * Subclasses register their AudioNodes/AudioParams by calling
 * registerInputNode / registerOutputNode in create(). The Rack then uses
 * getInputNode / getOutputNode to wire connections without knowing the
 * internal structure of any module.
 *
 * Works identically for stock AudioNodes and AudioWorklet-based modules —
 * both expose their connection points via the same port-keyed maps.
 */
export abstract class ModuleEngine {
  /** AudioNode (or AudioWorkletNode) that receives signal on each input port */
  protected inputNodes = new Map<string, AudioNode | AudioParam>();

  /** AudioNode that emits signal on each output port */
  protected outputNodes = new Map<string, AudioNode>();

  /** Spore listeners: portId -> Set of callbacks (for data ports) */
  private sporeListeners = new Map<string, Set<SporeListener>>();

  // ── Lifecycle ────────────────────────────────────────────────────────────

  /** Create all AudioNodes using the provided context. Called once by the Rack. */
  abstract create(ctx: AudioContext): void;

  /** Release all resources. Called when the module is removed from the rack. */
  abstract destroy(): void;

  // ── Parameters ───────────────────────────────────────────────────────────

  /**
   * Current value of every parameter. Panels draw from here and the Rack saves
   * from here, so sound, knobs and saves can't disagree. A panel that reads a
   * value in $derived() follows it, whoever changes it.
   */
  private values = new SvelteMap<string, ParamValue>();

  /** Told of every change, so it can be undone and saved. Set by the Rack. */
  onParameter: ((name: string, value: ParamValue) => void) | null = null;

  /**
   * Record manifest defaults. Called once by the Rack before create(). They are
   * not applied, so an engine's own starting values must match its manifest.
   * `shown` are values to show and not hear, for a machine that is only a picture.
   */
  initParameters(defs: ParameterDefinition[], shown: Record<string, ParamValue> = {}): void {
    for (const def of defs) this.values.set(def.id, shown[def.id] ?? def.default);
  }

  /** Set a named parameter value (knob turn, toggle, load, etc.). */
  setParameter(name: string, value: ParamValue): void {
    this.values.set(name, value);
    this.applyParameter(name, value);
    this.onParameter?.(name, value);
  }

  /** Current value of a parameter. Toggles are 0 or 1. */
  getParameter<T extends ParamValue>(name: string): T {
    return this.values.get(name) as T;
  }

  /** A copy of every current value, keyed by parameter id. */
  getParameters(): Record<string, ParamValue> {
    return Object.fromEntries(this.values);
  }

  /** Make a value take effect in the audio graph. Implemented by each engine. */
  protected abstract applyParameter(name: string, value: ParamValue): void;

  // ── Visualisation ────────────────────────────────────────────────────────

  /**
   * Optional signal visualisation tap.
   * Return an AnalyserNode if the module wants to expose real-time signal
   * data to the UI. Return null if not needed (zero cost — no allocations).
   */
  abstract getAnalyserNode(): AnalyserNode | null;

  // ── Port registration (called by subclasses inside create()) ─────────────

  protected registerInputNode(portId: string, node: AudioNode | AudioParam): void {
    this.inputNodes.set(portId, node);
  }

  protected registerOutputNode(portId: string, node: AudioNode): void {
    this.outputNodes.set(portId, node);
  }

  // ── Port access (called by the Rack) ─────────────────────────────────────

  /** Return the AudioNode or AudioParam that accepts signal on the given input port. */
  getInputNode(portId: string): AudioNode | AudioParam | undefined {
    return this.inputNodes.get(portId);
  }

  /** Return the AudioNode that emits signal on the given output port. */
  getOutputNode(portId: string): AudioNode | undefined {
    return this.outputNodes.get(portId);
  }

  // ── Spore (data) ports ───────────────────────────────────────────────────

  /** Emit data from a spore output port. All connected listeners receive it. */
  protected emitSpore(portId: string, data: object): void {
    const listeners = this.sporeListeners.get(portId);
    if (listeners) {
      for (const fn of listeners) fn(data as SporePayload);
    }
  }

  /** Subscribe to spore data on a given port. Returns unsubscribe function. */
  onSpore(portId: string, listener: SporeListener): () => void {
    if (!this.sporeListeners.has(portId)) {
      this.sporeListeners.set(portId, new Set());
    }
    this.sporeListeners.get(portId)!.add(listener);
    return () => {
      this.sporeListeners.get(portId)?.delete(listener);
    };
  }

  /**
   * A note cable was pulled out of this port. Modules that hold notes let go of
   * them here, or they would sound forever.
   */
  releaseInput(_portId: string): void {}

  // ── Wiring (delegated to the Rack, but convenient to have here too) ──────

  /**
   * Connect one of this module's output ports to an input port on another module.
   * The Rack calls this; subclasses should not need to override it.
   */
  connect(target: ModuleEngine, outputPortId: string, inputPortId: string): void {
    const src = this.outputNodes.get(outputPortId);
    const dst = target.inputNodes.get(inputPortId);

    if (!src) throw new Error(`Output port "${outputPortId}" not found`);
    if (!dst) throw new Error(`Input port "${inputPortId}" not found on target`);

    // AudioNode.connect() accepts both AudioNode and AudioParam
    src.connect(dst as AudioNode);
  }

  /**
   * Disconnect this module's output port from an input port on another module.
   */
  disconnect(target: ModuleEngine, outputPortId: string, inputPortId: string): void {
    const src = this.outputNodes.get(outputPortId);
    const dst = target.inputNodes.get(inputPortId);

    if (!src) return; // already destroyed — silently skip
    if (!dst) return;

    try {
      src.disconnect(dst as AudioNode);
    } catch {
      // disconnect() throws if the connection doesn't exist — ignore
    }
  }
}

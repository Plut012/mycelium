/** Stand-ins for the audio engine and browser storage, for testing rack behaviour. */

import { ModuleEngine, type ModuleManifest } from '$lib/engine/Module.js';
import type { PortDefinition, PortDirection, PortType } from '$lib/engine/Port.js';
import type { RackState } from '$lib/engine/Rack.js';
import type { Draft } from '$lib/rack/storage.js';

export class FakeEngine extends ModuleEngine {
  released: string[] = [];
  /** Everything done to it that could be heard. */
  log: string[] = [];
  create(): void { this.log.push('create'); }
  destroy(): void { this.log.push('destroy'); }
  getAnalyserNode(): null { return null; }
  protected applyParameter(name: string): void { this.log.push(name); }
  override releaseInput(portId: string): void { this.released.push(portId); }
  play(note: number): void { this.emitSpore('notes_out', { activeNotes: [note] }); }
  /** The cables that reach it now, as the engines would hear them. */
  private wired = new Map<string, Set<ModuleEngine>>();
  /** How many cables reach it by these jacks. */
  hears(at: string): number { return this.wired.get(at)?.size ?? 0; }
  get hearing(): number { return [...this.wired.values()].reduce((sum, s) => sum + s.size, 0); }
  private wire(target: ModuleEngine, from: string, to: string, by: 1 | -1): void {
    const at = `${from}>${to}`;
    const wired = (target as FakeEngine).wired;
    const sources = wired.get(at) ?? new Set();
    if (by > 0) sources.add(this);
    else sources.delete(this);
    wired.set(at, sources);
    this.log.push(`${by > 0 ? 'plug' : 'unplug'} ${at}`);
  }
  override connect(target: ModuleEngine, from: string, to: string): void { this.wire(target, from, to, 1); }
  override disconnect(target: ModuleEngine, from: string, to: string): void { this.wire(target, from, to, -1); }
}

const port = (direction: PortDirection) => (spec: string): PortDefinition => {
  const [id, name, type] = spec.split(' ');
  return { id, name, type: type as PortType, direction };
};
const machine = (id: string, drawer: ModuleManifest['drawer'], inputs: string[], outputs: string[], size = { gridWidth: 3, gridHeight: 4 }): [string, unknown] => [id, {
  manifest: {
    id, name: id[0].toUpperCase() + id.slice(1), category: 'utility', drawer, description: '', ...size,
    inputs: inputs.map(port('input')), outputs: outputs.map(port('output')),
    parameters: [{ id: 'level', name: 'Level', type: 'continuous', min: 0, max: 1, default: 0.5 }, { id: 'tone', name: 'Tone', type: 'continuous', min: 0, max: 1, default: 0 }],
  } satisfies ModuleManifest,
  component: null,
  createEngine: () => new FakeEngine(),
}];

export const fakeRegistry = {
  moduleRegistry: new Map([
    /** Has one of everything: audio in and out, notes in and out. */
    machine('fake', 'shape', ['in In audio', 'notes_in Notes spore'], ['out Out audio', 'notes_out Notes spore']),
    machine('keys', 'play', [], ['pitch Pitch control', 'gate Gate control', 'notes_out Notes spore']),
    machine('wobble', 'movement', ['rate Rate control', 'gate Gate control'], ['cv Out control']),
    machine('speaker', 'listen', ['in In audio'], []),
  ]),
};

// ── Storage ───────────────────────────────────────────────────────────────────

/** One for every page a test opens, as storage is one for every tab. */
const browser = ((globalThis as { browser?: unknown }).browser ??= {
  stored: new Map(), drafts: new Map(), last: { wall: null }, broken: { walls: false, drafts: false },
}) as {
  stored: Map<string, RackState>;
  drafts: Map<string, Draft>;
  last: { wall: string | null };
  /** Set to make one fail, as on a full disk or in a private window. */
  broken: { walls: boolean; drafts: boolean };
};
export const { stored, drafts, last, broken } = browser;
const check = () => { if (broken.walls) throw new Error('full'); };
const same = (a: RackState, b: RackState) => JSON.stringify([a.name, a.modules, a.connections]) === JSON.stringify([b.name, b.modules, b.connections]);

export const fakeStorage = {
  putWall: async (state: RackState, base: number | undefined) => {
    check();
    const there = stored.get(state.id);
    if (there && there.savedAt !== base && !same(there, state)) return false;
    stored.set(state.id, structuredClone(state));
    return true;
  },
  getWall: async (id: string) => { check(); return structuredClone(stored.get(id)); },
  getWalls: async () => { check(); return [...stored.values()].map((s) => structuredClone(s)); },
  removeWall: async (id: string) => { check(); stored.delete(id); },
  putDraft: (key: string, draft: Draft) => {
    if (broken.drafts) return false;
    drafts.set(key, structuredClone(draft));
    return true;
  },
  dropDraft: (key: string) => { drafts.delete(key); },
  claimDrafts: () => {},
  leftDrafts: async () => [...drafts],
  lastWall: () => last.wall,
  rememberWall: (id: string | null) => { last.wall = id; },
};

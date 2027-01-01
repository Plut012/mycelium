import { describe, expect, it, vi } from 'vitest';
import { fromHash, toHash } from '$lib/engine/link.js';
import { Rack, type RackState } from '$lib/engine/Rack.js';
import { ModuleEngine, type ModuleManifest } from '$lib/engine/Module.js';
import type { ParameterDefinition, ParamValue } from '$lib/engine/Parameter.js';
import { moduleRegistry } from '$lib/modules/registry.js';

const panels = import.meta.glob<string>('/src/lib/modules/*/Module.svelte', {
  query: '?raw', import: 'default', eager: true,
});

/** A value that differs from the default and is valid for the parameter. */
function changed(def: ParameterDefinition): ParamValue {
  if (def.id === 'instrument') return 'trumpet';
  if (def.steps) return def.steps.find((s) => s !== def.default)!;
  if (def.type === 'toggle') return def.default ? 0 : 1;
  return def.default === def.max ? def.min! : def.max!;
}

/** The engine's own plain fields, apart from the base class's record. */
function ownState(engine: ModuleEngine): Record<string, unknown> {
  const isSimple = (v: unknown) => ['number', 'string', 'boolean'].includes(typeof v);
  const isPlain = (v: unknown) =>
    isSimple(v) ||
    ((v as object)?.constructor === Object && Object.values(v as object).every(isSimple));
  return structuredClone(Object.fromEntries(
    Object.entries(engine).filter(([k, v]) => k !== 'values' && isPlain(v)),
  ));
}

describe.each([...moduleRegistry.values()].map((e) => [e.manifest.id, e] as const))('%s', (id, entry) => {
  const { parameters } = entry.manifest;

  it("starts from its manifest's defaults", () => {
    vi.useFakeTimers();
    const engine = entry.createEngine();
    const before = ownState(engine);
    engine.initParameters(parameters);
    for (const def of parameters) engine.setParameter(def.id, def.default);
    expect(ownState(engine)).toEqual(before);
    vi.useRealTimers();
  });

  it('remembers every parameter it is given', () => {
    vi.useFakeTimers();
    const engine = entry.createEngine();
    engine.initParameters(parameters);
    for (const def of parameters) engine.setParameter(def.id, changed(def));
    expect(engine.getParameters()).toEqual(
      Object.fromEntries(parameters.map((d) => [d.id, changed(d)])),
    );
    vi.useRealTimers();
  });

  it('declares every parameter its panel sets', () => {
    const panel = panels[`/src/lib/modules/${id}/Module.svelte`];
    const used = [...panel.matchAll(/(?:setParameter|setParam|getParameter(?:<[^>]*>)?)\('([^']+)'/g)];
    const declared = parameters.map((d) => d.id);
    for (const [, name] of used) expect(declared).toContain(name);
  });
});

describe('Rack', () => {
  class FakeEngine extends ModuleEngine {
    create(): void {}
    destroy(): void {}
    getAnalyserNode(): null { return null; }
    protected applyParameter(): void {}
  }
  const manifest: ModuleManifest = {
    id: 'fake', name: 'Fake', category: 'utility', drawer: 'shape', description: '', inputs: [], outputs: [],
    parameters: [
      { id: 'level', name: 'Level', type: 'continuous', min: 0, max: 1, default: 0.5 },
      { id: 'shape', name: 'Shape', type: 'select', steps: ['a', 'b'], default: 'a' },
    ],
  };
  function rackWithChanges(): Rack {
    const rack = new Rack({} as AudioContext);
    const { engine } = rack.addModule(new FakeEngine(), manifest, { x: 0, y: 0 });
    engine.setParameter('level', 0.9);
    return rack;
  }

  it('saves current values', () => {
    const state = rackWithChanges().serialize();
    expect(state.modules[0].parameters).toEqual({ level: 0.9, shape: 'a' });
  });

  it('carries values through a share link', async () => {
    const state: RackState = { version: 4, id: 'r', name: 'Näme', theme: 'cream', ...rackWithChanges().serialize() };
    expect(await fromHash(await toHash(state))).toEqual(state);
  });

  it.each(['#nonsense', '#', '#H4sIAAAAAAAAA6tWKkpNLFayUlAqS8wpTlWqBQBN1wuCFAAAAA'])('refuses a link that holds no rack: %s', async (hash) => {
    await expect(fromHash(hash)).rejects.toThrow();
  });

  it('tells of a turned control, and not of values it starts with', () => {
    const rack = new Rack({} as AudioContext);
    const heard = vi.fn();
    rack.onParameter = heard;
    const { engine, id } = rack.addModule(new FakeEngine(), manifest, { x: 0, y: 0 }, 'm', { level: 0.3 });
    expect(heard).not.toHaveBeenCalled();
    engine.setParameter('level', 0.4);
    expect(heard).toHaveBeenCalledWith(id, 'level', 0.4);
  });

  it('hands out copies, so callers cannot change an engine by accident', () => {
    const engine = [...rackWithChanges().modules.values()][0].engine;
    engine.getParameters().level = 0;
    expect(engine.getParameter('level')).toBe(0.9);
  });
});

describe('note cables', () => {
  it.each([
    ['arpeggiator', 'note_in', { activeNotes: [60, 64] }, 'note_out'],
  ])('%s passes silence on when its input is unplugged', (id, input, held, output) => {
    const entry = moduleRegistry.get(id)!;
    const rack = new Rack({} as AudioContext);
    const engine = rack.addModule(entry.createEngine(), entry.manifest, { x: 0, y: 0 }).engine;
    const heard: unknown[] = [];
    engine.onSpore(output, (data) => heard.push(data.activeNotes));
    // What the Rack does to deliver notes along a cable
    (engine as any).sporeListeners.get(input).forEach((listen: (data: unknown) => void) => listen(held));
    expect(heard.at(-1)).not.toEqual([]);
    engine.releaseInput(input);
    expect(heard.at(-1)).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { moduleRegistry } from '$lib/modules/registry.js';
import { archivedModules } from '$lib/modules/archived.js';
import { startersFor } from '$lib/starters/index.js';

describe.each(startersFor(true).map((s) => [s.name, s] as const))('%s', (_, starter) => {
  const manifestOf = (key: string) => {
    const module = starter.modules.find((m) => (m.key ?? m.type) === key);
    return module && moduleRegistry.get(module.type)?.manifest;
  };

  it('uses modules, values and ports that exist', () => {
    for (const { type, params = {} } of starter.modules) {
      const manifest = moduleRegistry.get(type);
      expect(manifest, type).toBeDefined();
      for (const [id, value] of Object.entries(params)) {
        const def = manifest!.manifest.parameters.find((p) => p.id === id);
        expect(def, `${type}.${id}`).toBeDefined();
        if (def!.steps) expect(def!.steps).toContain(value);
        else if (def!.type !== 'toggle') {
          expect(value).toBeGreaterThanOrEqual(def!.min!);
          expect(value).toBeLessThanOrEqual(def!.max!);
        }
      }
    }
    for (const { from, to } of starter.connections) {
      const out = manifestOf(from.key)?.outputs.find((p) => p.id === from.port);
      const into = manifestOf(to.key)?.inputs.find((p) => p.id === to.port);
      expect(out, `${from.key}.${from.port}`).toBeDefined();
      expect(into?.type, `${to.key}.${to.port}`).toBe(out!.type);
    }
  });

  it('names every module once', () => {
    const keys = starter.modules.map((m) => m.key ?? m.type);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

it('offers what suits the device first', () => {
  expect(startersFor(true).map((s) => s.id)).toEqual(['duet', 'hex-keys', 'hex-qwerty']);
  expect(startersFor(false)[0].id).toBe('hex-qwerty');
});

it('lists no module as archived that is still here', () => {
  for (const id of Object.keys(archivedModules)) expect(moduleRegistry.has(id)).toBe(false);
});

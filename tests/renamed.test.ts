import { describe, expect, it } from 'vitest';
import type { RackState } from '$lib/engine/Rack.js';
import { archivedModules } from '$lib/modules/archived.js';
import { driveAt } from '$lib/modules/overdrive/engine.js';
import { asToday, renamedModules } from '$lib/modules/renamed.js';
import { moduleRegistry } from '$lib/modules/registry.js';

type Settings = Record<string, number | string>;
const wall = (type: string, parameters: Settings = {}): RackState => ({
  version: 4, id: 'w', name: 'Old', theme: 'navy', connections: [],
  modules: [{ id: 'm', type, position: { x: 2, y: 3 }, size: { w: 4, h: 6 }, parameters }],
});
const today = (type: string, parameters?: Settings) => asToday(wall(type, parameters)).modules[0];

/** What each old machine could be set to, at its ends and in between. */
const OLD: Record<string, Record<string, (number | string)[]>> = {
  'king-of-tone': { volume: [0, 1], gain: [0, 0.4, 1], tone: [0, 1], presence: [0, 1], mode: ['boost', 'od', 'dist'], gainLevel: ['low', 'high'], engaged: [0, 1] },
  bluesbreaker: { volume: [0, 1], gain: [0, 0.4, 1], tone: [0, 1], presence: [0, 1], mode: ['boost', 'od', 'dist'], gainLevel: ['low', 'high'], engaged: [0, 1] },
  'rust-bucket': { volume: [0, 1], boost: [0, 1], fuzz: [0, 1], octave: [0, 1] },
  arp87: { level: [0, 1], dampen: [0, 1], repeats: [0, 1], ratio: [0, 1, 2, 3, 4], x: [0, 1], program: ['digital', 'analog', 'lofi', 'slap'], interval: [100, 500, 2000], trails: [0, 1], engaged: [0, 1] },
  delay: { delayTime: [0, 0.5, 2], feedback: [0, 0.95], mix: [0, 0.35, 1] },
  hammertone: { time: [0, 0.4, 1], damp: [0, 1], level: [0, 1], type: ['hall', 'room', 'plate'], tone: [0, 1], engaged: [0, 1] },
  reverb: { size: ['small', 'medium', 'large', 'hall'], decay: [0.1, 2, 6], mix: [0, 0.35, 1], damping: [0, 1] },
  squeezer: { sustain: [0, 1], level: [0, 1], engaged: [0, 1] },
  'x-factor': { x: [0, 1] },
  halo: { decay: [1, 20], mix: [0, 1], damping: [0, 1], shimmer: [0, 1], shimmer_amount: [0, 1] },
  euclid: { tempo: [40, 240], steps: [1, 16], fills: [0, 16], rotate: [0, 15], running: [0, 1] },
  bloom: { time: [0, 1] },
  monitor: { fifths: [0, 1] },
};

it('knows every machine that was renamed', () => expect(Object.keys(OLD).sort()).toEqual([...renamedModules].sort()));

describe.each(renamedModules)('a wall with a %s', (type) => {
  it('opens with a machine that is here', () => {
    expect(moduleRegistry.has(type)).toBe(false);
    expect(type in archivedModules).toBe(false);
    expect(moduleRegistry.has(today(type).type)).toBe(true);
  });

  it('gives it every setting, wherever the old ones were', () => {
    const { parameters } = moduleRegistry.get(today(type).type)!.manifest;
    const cases = Object.entries(OLD[type]).flatMap(([id, values]) => values.map((v) => ({ [id]: v })));
    for (const old of [{}, ...cases]) {
      const settings = today(type, old).parameters;
      expect(Object.keys(settings).sort()).toEqual(parameters.map((p) => p.id).sort());
      for (const def of parameters) {
        const value = settings[def.id];
        if (def.steps) expect(def.steps, `${def.id} from ${JSON.stringify(old)}`).toContain(value);
        else if (def.type !== 'toggle') {
          expect(value, `${def.id} from ${JSON.stringify(old)}`).toBeGreaterThanOrEqual(def.min! - 1e-9);
          expect(value, `${def.id} from ${JSON.stringify(old)}`).toBeLessThanOrEqual(def.max! + 1e-9);
        }
      }
    }
  });

  it('keeps its place and its id', () => expect(today(type)).toMatchObject({ id: 'm', position: { x: 2, y: 3 } }));
});

describe('the same sound', () => {
  it('a drive is pushed as hard as it was', () => {
    for (const gain of [0, 0.35, 0.7, 1]) {
      expect(driveAt(today('king-of-tone', { gain }).parameters.gain as number, 'open')).toBeCloseTo(1 + gain * 7);
      expect(driveAt(today('king-of-tone', { gain, gainLevel: 'high' }).parameters.gain as number, 'open')).toBeCloseTo(1 + gain * 29);
      expect(driveAt(today('bluesbreaker', { gain }).parameters.gain as number, 'warm')).toBeCloseTo(1 + gain * 5);
      expect(driveAt(today('bluesbreaker', { gain, gainLevel: 'high' }).parameters.gain as number, 'warm')).toBeCloseTo(1 + gain * 21);
    }
  });
  it('a delay reaches its two seconds, and its whole mix', () => {
    expect(today('delay', { delayTime: 2, mix: 0.25 }).parameters).toMatchObject({ time: 2, beat: '1/4', dry: 0.75, wet: 0.25, tone: 1, wobble: 0 });
  });
  it('a slap keeps its own five times', () => {
    expect(today('arp87', { program: 'slap', ratio: 1 }).parameters).toMatchObject({ time: 0.085, beat: '1/4', voice: 'clean' });
  });
  it('an echo that stopped at a second still does', () => {
    expect(today('arp87', { interval: 2000, ratio: 1 }).parameters.time as number * 0.75).toBeCloseTo(1);
  });
  it('fills in what an old save left out with what the old machine started from', () => {
    expect(today('rust-bucket').parameters).toMatchObject({ boost: 1, fuzz: 0 });
    expect(today('halo').parameters).toMatchObject({ octave: 0 });
    expect(today('bloom').parameters).toMatchObject({ time: 0 });
  });
});

describe('cables', () => {
  it('follow jacks that have another name', () => {
    const state = wall('arp87');
    state.modules.push({ ...state.modules[0], id: 'k', type: 'king-of-tone' }, { ...state.modules[0], id: 'h', type: 'hammertone' }, { ...state.modules[0], id: 'l', type: 'lfo' });
    const lead = (to: string, portId: string) => ({ id: to + portId, from: { moduleId: 'l', portId: 'cv_out' }, to: { moduleId: to, portId }, colour: 2, pegs: [{ x: 1, y: 1 }] });
    state.connections = [lead('m', 'x_cv'), lead('m', 'time_cv'), lead('k', 'volume_cv'), lead('h', 'level_cv')];
    const { connections, modules } = asToday(state);
    expect(connections.map((c) => c.to.portId)).toEqual(['wobble_cv', 'time_cv', 'level_cv', 'wet_cv']);
    expect(connections[0]).toMatchObject({ id: 'mx_cv', colour: 2, pegs: [{ x: 1, y: 1 }] });
    for (const c of connections) {
      const { inputs } = moduleRegistry.get(modules.find((m) => m.id === c.to.moduleId)!.type)!.manifest;
      expect(inputs.map((p) => p.id)).toContain(c.to.portId);
    }
  });

  it('keep every jack the old machines had', () => {
    const ports: Record<string, string[]> = {
      'king-of-tone': ['audio_in', 'gain_cv', 'volume_cv', 'audio_out'], bluesbreaker: ['audio_in', 'gain_cv', 'volume_cv', 'audio_out'], 'rust-bucket': ['audio_in', 'audio_out'],
      arp87: ['audio_in', 'time_cv', 'repeats_cv', 'x_cv', 'audio_out'], delay: ['audio_in', 'audio_out'], hammertone: ['audio_in', 'level_cv', 'audio_out'], reverb: ['audio_in', 'audio_out'],
      squeezer: ['audio_in', 'sustain_cv', 'level_cv', 'audio_out'], 'x-factor': ['audio_in', 'audio_out', 'drift_out'], halo: ['audio_in', 'audio_out'],
      euclid: ['gate_out'], bloom: ['note_in', 'note_out'], monitor: ['audio_in', 'audio_out'],
    };
    for (const [type, ids] of Object.entries(ports)) {
      const state = wall(type);
      state.connections = ids.map((portId) => ({ id: portId, from: { moduleId: 'm', portId }, to: { moduleId: 'm', portId } }));
      const { modules, connections } = asToday(state);
      const { inputs, outputs } = moduleRegistry.get(modules[0].type)!.manifest;
      for (const c of connections) expect([...inputs, ...outputs].map((p) => p.id), `${type} ${c.id}`).toContain(c.to.portId);
    }
  });
});

it('leaves a wall of today alone', () => {
  const state = wall('filter', { Q: 3 });
  expect(asToday(state)).toBe(state);
  const once = asToday(wall('halo', { decay: 9 }));
  expect(asToday(once)).toBe(once);
});

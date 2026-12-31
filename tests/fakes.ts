/** Stand-ins for the audio engine and browser storage, for testing rack behaviour. */

import { ModuleEngine, type ModuleManifest } from '$lib/engine/Module.js';
import type { RackState } from '$lib/engine/Rack.js';

export class FakeEngine extends ModuleEngine {
  released: string[] = [];
  create(): void {}
  destroy(): void {}
  getAnalyserNode(): null { return null; }
  protected applyParameter(): void {}
  override releaseInput(portId: string): void { this.released.push(portId); }
  play(note: number): void { this.emitSpore('notes_out', { activeNotes: [note] }); }
  // No audio nodes to join
  override connect(): void {}
  override disconnect(): void {}
}

/** Has one of everything: audio in and out, notes in and out, one knob. */
const manifest: ModuleManifest = {
  id: 'fake', name: 'Fake', category: 'utility', description: '',
  inputs: [
    { id: 'in', name: 'In', type: 'audio', direction: 'input' },
    { id: 'notes_in', name: 'Notes in', type: 'spore', direction: 'input' },
  ],
  outputs: [
    { id: 'out', name: 'Out', type: 'audio', direction: 'output' },
    { id: 'notes_out', name: 'Notes out', type: 'spore', direction: 'output' },
  ],
  parameters: [{ id: 'level', name: 'Level', type: 'continuous', min: 0, max: 1, default: 0.5 }],
};

export const fakeRegistry = {
  moduleRegistry: new Map([['fake', { manifest, component: null, createEngine: () => new FakeEngine() }]]),
};

export const stored = new Map<string, RackState>();

export const fakeStorage = {
  putSave: async (state: RackState) => { stored.set(state.id, structuredClone(state)); },
  getSave: async (id: string) => structuredClone(stored.get(id)),
  getAllSaves: async () => [...stored.values()].map((s) => structuredClone(s)),
  removeSave: async (id: string) => { stored.delete(id); },
};

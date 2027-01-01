import type { ModuleManifest } from '$lib/engine/Module.js';

export const scopeManifest: ModuleManifest = {
  id: 'scope',
  name: 'Scope',
  category: 'utility',
  drawer: 'listen',
  description: 'Shows you the sound: its wave, its pitches over time, its notes and its level. What goes through is untouched.',
  gridWidth: 8,
  gridHeight: 6,
  inputs: [
    { id: 'audio_in', name: 'In', type: 'audio', direction: 'input' },
  ],
  outputs: [
    { id: 'audio_out', name: 'Thru', type: 'audio', direction: 'output' },
  ],
  parameters: [
    { id: 'fifths', name: 'Fifths', type: 'toggle', default: 0 },
  ],
};

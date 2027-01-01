import type { ModuleManifest } from '$lib/engine/Module.js';

export const fuzzManifest: ModuleManifest = {
  id: 'fuzz',
  name: 'Fuzz',
  category: 'effect',
  drawer: 'dirt',
  description: 'A torn, sputtering fuzz, with a boost to push it and an octave above to follow it. The octave sings best on a sound that is already dirty.',
  gridWidth: 5,
  gridHeight: 6,
  inputs: [
    { id: 'audio_in', name: 'In', type: 'audio', direction: 'input' },
  ],
  outputs: [
    { id: 'audio_out', name: 'Out', type: 'audio', direction: 'output' },
  ],
  parameters: [
    { id: 'level', name: 'Level', type: 'continuous', min: 0, max: 1, default: 0.7 },
    { id: 'boost',  name: 'Boost',  type: 'stepped',    min: 0, max: 1, default: 0 },
    { id: 'fuzz',   name: 'Fuzz',   type: 'stepped',    min: 0, max: 1, default: 1 },
    { id: 'octave', name: 'Octave', type: 'stepped',    min: 0, max: 1, default: 0 },
  ],
};

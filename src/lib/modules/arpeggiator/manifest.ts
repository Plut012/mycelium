import type { ModuleManifest } from '$lib/engine/Module.js';

export const arpeggiatorManifest: ModuleManifest = {
  id: 'arpeggiator',
  name: 'Arpeggiator',
  category: 'modulation',
  drawer: 'movement',
  description:
    'Takes the chord you hold and plays its notes one after another, from a slow walk to a wash.',
  gridWidth: 5,
  gridHeight: 5,
  inputs: [
    { id: 'note_in', name: 'Notes', type: 'spore', direction: 'input' },
  ],
  outputs: [
    { id: 'note_out', name: 'Notes', type: 'spore', direction: 'output' },
  ],
  parameters: [
    {
      id: 'time',
      name: 'Speed',
      type: 'continuous',
      min: 0,
      max: 1,
      default: 0.35,
    },
  ],
};

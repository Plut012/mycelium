import type { ModuleManifest } from '$lib/engine/Module.js';

export const tapeWearManifest: ModuleManifest = {
  id: 'tape-wear',
  name: 'Tape Wear',
  category: 'effect',
  drawer: 'dirt',
  description:
    'Plays sound back from a tired tape: one knob from new to nearly worn through. Its drift can unsteady other machines too.',
  gridWidth: 6,
  gridHeight: 5,
  inputs: [
    { id: 'audio_in', name: 'Audio In', type: 'audio', direction: 'input' },
  ],
  outputs: [
    { id: 'audio_out', name: 'Audio Out', type: 'audio', direction: 'output' },
    { id: 'drift_out', name: 'Drift', type: 'control', direction: 'output' },
  ],
  parameters: [
    {
      id: 'wear',
      name: 'Wear',
      type: 'continuous',
      min: 0,
      max: 1,
      default: 0.3,
    },
  ],
};

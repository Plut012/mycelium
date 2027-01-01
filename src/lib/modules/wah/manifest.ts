import type { ModuleManifest } from '$lib/engine/Module.js';

export const wahManifest: ModuleManifest = {
  id: 'wah',
  name: 'Wah',
  category: 'filter',
  drawer: 'shape',
  description: 'A filter that talks. Rock its plate by hand, or let an LFO or an envelope do it.',
  gridWidth: 5,
  gridHeight: 5,
  inputs: [
    { id: 'audio_in',    name: 'In',      type: 'audio',   direction: 'input' },
    { id: 'position_cv', name: 'Sweep CV', type: 'control', direction: 'input' },
  ],
  outputs: [
    { id: 'audio_out', name: 'Out', type: 'audio', direction: 'output' },
  ],
  parameters: [
    {
      id: 'position',
      name: 'Position',
      type: 'continuous',
      min: 0,
      max: 1,
      default: 0.45,
    },
    {
      id: 'engaged',
      name: 'Engaged',
      type: 'stepped',
      min: 0,
      max: 1,
      default: 1,
    },
  ],
};

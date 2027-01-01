import type { ModuleManifest } from '$lib/engine/Module.js';

export const shimmerManifest: ModuleManifest = {
  id: 'shimmer',
  name: 'Shimmer',
  category: 'effect',
  drawer: 'space',
  description: 'A long, lush tail that rises: each pass through it comes back an octave higher. Switch that off for a plain big space.',
  gridWidth: 6,
  gridHeight: 7,
  inputs: [
    { id: 'audio_in', name: 'Audio In', type: 'audio', direction: 'input' },
  ],
  outputs: [
    { id: 'audio_out', name: 'Audio Out', type: 'audio', direction: 'output' },
  ],
  parameters: [
    {
      id: 'decay',
      name: 'Decay',
      type: 'continuous',
      min: 1,
      max: 20,
      default: 6,
      unit: 's',
    },
    {
      id: 'mix',
      name: 'Mix',
      type: 'continuous',
      min: 0,
      max: 1,
      default: 0.5,
    },
    {
      id: 'damping',
      name: 'Damp',
      type: 'continuous',
      min: 0,
      max: 1,
      default: 0.4,
    },
    {
      id: 'octave',
      name: 'Octave up',
      type: 'toggle',
      default: 1,
    },
    {
      id: 'octave_amount',
      name: 'Amount',
      type: 'continuous',
      min: 0,
      max: 1,
      default: 0.5,
    },
  ],
};

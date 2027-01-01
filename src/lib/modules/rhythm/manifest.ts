import type { ModuleManifest } from '$lib/engine/Module.js';

export const rhythmManifest: ModuleManifest = {
  id: 'rhythm',
  name: 'Rhythm',
  category: 'source',
  drawer: 'movement',
  description: 'Opens a gate in a rhythm: so many hits, spread as evenly as they will go around so many steps.',
  gridWidth: 6,
  gridHeight: 6,
  inputs: [],
  outputs: [
    { id: 'gate_out', name: 'Gate', type: 'control', direction: 'output' },
  ],
  parameters: [
    {
      id: 'tempo',
      name: 'Tempo',
      type: 'continuous',
      min: 40,
      max: 240,
      default: 120,
    },
    {
      id: 'steps',
      name: 'Steps',
      type: 'stepped',
      min: 1,
      max: 16,
      default: 8,
    },
    {
      id: 'hits',
      name: 'Hits',
      type: 'stepped',
      min: 0,
      max: 16,
      default: 3,
    },
    {
      id: 'shift',
      name: 'Shift',
      type: 'stepped',
      min: 0,
      max: 15,
      default: 0,
    },
    {
      id: 'running',
      name: 'Running',
      type: 'stepped',
      min: 0,
      max: 1,
      default: 1,
    },
  ],
};

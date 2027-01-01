import type { ModuleManifest } from '$lib/engine/Module.js';

export const compressorManifest: ModuleManifest = {
  id: 'compressor',
  name: 'Compressor',
  category: 'effect',
  drawer: 'shape',
  description: 'Evens out loud and quiet, so notes sustain. The needle shows how hard it squeezes.',
  gridWidth: 5,
  gridHeight: 5,
  inputs: [
    { id: 'audio_in',   name: 'In',         type: 'audio',   direction: 'input' },
    { id: 'sustain_cv', name: 'Sustain CV', type: 'control', direction: 'input' },
    { id: 'level_cv',   name: 'Level CV',   type: 'control', direction: 'input' },
  ],
  outputs: [
    { id: 'audio_out', name: 'Out', type: 'audio', direction: 'output' },
  ],
  parameters: [
    {
      id: 'sustain',
      name: 'Sustain',
      type: 'continuous',
      min: 0,
      max: 1,
      default: 0.5,
    },
    {
      id: 'level',
      name: 'Level',
      type: 'continuous',
      min: 0,
      max: 1,
      default: 0.7,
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

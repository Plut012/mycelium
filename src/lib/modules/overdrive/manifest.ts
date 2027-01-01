import type { ModuleManifest } from '$lib/engine/Module.js';

export const overdriveManifest: ModuleManifest = {
  id: 'overdrive',
  name: 'Overdrive',
  category: 'effect',
  drawer: 'dirt',
  description: 'Pushes a sound until it growls. Open keeps its shape and its edge; Warm is thicker, and gives a little.',
  gridWidth: 6,
  gridHeight: 6,
  inputs: [
    { id: 'audio_in',  name: 'In',       type: 'audio',   direction: 'input' },
    { id: 'gain_cv',   name: 'Gain CV',  type: 'control', direction: 'input' },
    { id: 'level_cv',  name: 'Level CV', type: 'control', direction: 'input' },
  ],
  outputs: [
    { id: 'audio_out', name: 'Out', type: 'audio', direction: 'output' },
  ],
  parameters: [
    { id: 'voice',    name: 'Voice',    type: 'select', steps: ['open', 'warm'], default: 'open' },
    { id: 'clip',     name: 'Clip',     type: 'select', steps: ['soft', 'medium', 'hard'], default: 'medium' },
    { id: 'gain',     name: 'Gain',     type: 'continuous', min: 0, max: 1, default: 0.3 },
    { id: 'tone',     name: 'Tone',     type: 'continuous', min: 0, max: 1, default: 0.5 },
    { id: 'presence', name: 'Presence', type: 'continuous', min: 0, max: 1, default: 0.3 },
    { id: 'level',    name: 'Level',    type: 'continuous', min: 0, max: 1, default: 0.6 },
    { id: 'engaged',  name: 'Engaged',  type: 'stepped',    min: 0, max: 1, default: 1 },
  ],
};

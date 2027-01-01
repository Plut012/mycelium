import type { ModuleManifest } from '$lib/engine/Module.js';

export const roomManifest: ModuleManifest = {
  id: 'room',
  name: 'Room',
  category: 'effect',
  drawer: 'space',
  description: 'Puts the sound in a room. Choose which, and how long it rings.',
  gridWidth: 6,
  gridHeight: 6,
  inputs: [
    { id: 'audio_in', name: 'In',     type: 'audio',   direction: 'input' },
    { id: 'wet_cv',   name: 'Wet CV', type: 'control', direction: 'input' },
  ],
  outputs: [
    { id: 'audio_out', name: 'Out', type: 'audio', direction: 'output' },
  ],
  parameters: [
    { id: 'room',    name: 'Room',    type: 'select', steps: ['small', 'studio', 'medium', 'large', 'hall', 'vast', 'plate'], default: 'hall' },
    { id: 'decay',   name: 'Decay',   type: 'continuous', min: 0.1, max: 6, default: 2.5, unit: 's' },
    { id: 'damp',    name: 'Damp',    type: 'continuous', min: 0, max: 1, default: 0.5 },
    { id: 'dry',     name: 'Dry',     type: 'continuous', min: 0, max: 1, default: 1 },
    { id: 'wet',     name: 'Wet',     type: 'continuous', min: 0, max: 1, default: 0.35 },
    { id: 'dark',    name: 'Dark',    type: 'stepped',    min: 0, max: 1, default: 0 },
    { id: 'engaged', name: 'Engaged', type: 'stepped',    min: 0, max: 1, default: 1 },
  ],
};

import type { ModuleManifest } from '$lib/engine/Module.js';

export const echoManifest: ModuleManifest = {
  id: 'echo',
  name: 'Echo',
  category: 'effect',
  drawer: 'space',
  description: 'Says everything again, and again. Set the time by hand or tap it in, up to two seconds.',
  gridWidth: 8,
  gridHeight: 6,
  inputs: [
    { id: 'audio_in',   name: 'In',         type: 'audio',   direction: 'input' },
    { id: 'time_cv',    name: 'Time CV',    type: 'control', direction: 'input' },
    { id: 'repeats_cv', name: 'Repeats CV', type: 'control', direction: 'input' },
    { id: 'wobble_cv',  name: 'Wobble CV',  type: 'control', direction: 'input' },
  ],
  outputs: [
    { id: 'audio_out', name: 'Out', type: 'audio', direction: 'output' },
  ],
  parameters: [
    { id: 'time',    name: 'Time',    type: 'continuous', min: 0, max: 2, default: 0.5, unit: 's' },
    { id: 'beat',    name: 'Beat',    type: 'select', steps: ['1/4', '1/8d', '1/8', '1/16d', '1/16'], default: '1/4' },
    { id: 'voice',   name: 'Voice',   type: 'select', steps: ['clean', 'warm', 'radio'], default: 'clean' },
    { id: 'repeats', name: 'Repeats', type: 'continuous', min: 0, max: 1, default: 0.4 },
    { id: 'tone',    name: 'Tone',    type: 'continuous', min: 0, max: 1, default: 0.6 },
    { id: 'wobble',  name: 'Wobble',  type: 'continuous', min: 0, max: 1, default: 0.2 },
    { id: 'dry',     name: 'Dry',     type: 'continuous', min: 0, max: 1, default: 1 },
    { id: 'wet',     name: 'Wet',     type: 'continuous', min: 0, max: 1, default: 0.5 },
    { id: 'trails',  name: 'Trails',  type: 'stepped',    min: 0, max: 1, default: 1 },
    { id: 'engaged', name: 'Engaged', type: 'stepped',    min: 0, max: 1, default: 1 },
  ],
};

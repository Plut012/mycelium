import type { ModuleManifest } from '$lib/engine/Module.js';

export const kingOfToneManifest: ModuleManifest = {
  id: 'king-of-tone',
  name: 'King of Tone',
  category: 'effect',
  drawer: 'dirt',
  description: 'Throne of Tone, King voicing — open, transparent overdrive with headroom. The octave-feeder: Mode=OD, low gain, into a saturating stage.',
  gridWidth: 4,
  gridHeight: 6,
  inputs: [
    { id: 'audio_in',  name: 'In',        type: 'audio',   direction: 'input' },
    { id: 'gain_cv',   name: 'Gain CV',   type: 'control', direction: 'input' },
    { id: 'volume_cv', name: 'Volume CV', type: 'control', direction: 'input' },
  ],
  outputs: [
    { id: 'audio_out', name: 'Out', type: 'audio', direction: 'output' },
  ],
  parameters: [
    { id: 'volume',    name: 'Volume',     type: 'continuous', min: 0, max: 1, default: 0.6 },
    { id: 'gain',      name: 'Gain',       type: 'continuous', min: 0, max: 1, default: 0.4 },
    { id: 'tone',      name: 'Tone',       type: 'continuous', min: 0, max: 1, default: 0.5 },
    { id: 'presence',  name: 'Presence',   type: 'continuous', min: 0, max: 1, default: 0.3 },
    { id: 'mode',      name: 'Mode',       type: 'select', steps: ['boost', 'od', 'dist'], default: 'od' },
    { id: 'gainLevel', name: 'Gain level', type: 'select', steps: ['low', 'high'], default: 'low' },
    { id: 'engaged',   name: 'Engaged',    type: 'stepped',    min: 0, max: 1, default: 1 },
  ],
};

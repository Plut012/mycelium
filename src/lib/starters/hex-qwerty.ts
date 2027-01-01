import type { Starter } from './types.js';

/** A warm pad with a long tail, on the keys under your hands. */
export const hexQwerty: Starter = {
  id: 'hex-qwerty',
  name: 'Hex Qwerty',
  description: 'The same chord shapes on your keyboard. Made for a laptop.',
  modules: [
    { type: 'hex-qwerty', params: { octave: 3 } },
    { type: 'sampler', params: { tone: 'warm-pad', attack: 0.02, release: 1, brightness: 0.35, volume: 0.7 } },
    { type: 'shimmer', params: { decay: 5, mix: 0.35, damping: 0.5, octave: 0, octave_amount: 0.5 } },
    { type: 'output', params: { volume: 0.3 } },
  ],
  connections: [
    { from: { key: 'hex-qwerty', port: 'note_data' }, to: { key: 'sampler', port: 'note_data' } },
    { from: { key: 'sampler', port: 'audio_out' }, to: { key: 'shimmer', port: 'audio_in' } },
    { from: { key: 'shimmer', port: 'audio_out' }, to: { key: 'output', port: 'audio_in' } },
  ],
};

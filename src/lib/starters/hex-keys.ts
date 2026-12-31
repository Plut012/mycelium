import type { Starter } from './types.js';

/** The Tin's own voice under chord shapes. */
export const hexKeys: Starter = {
  id: 'hex-keys',
  name: 'Hex Keys',
  description: 'Chords as shapes you can touch. Made for a phone.',
  modules: [
    { type: 'hex-keyboard', params: { octave: 4 } },
    { type: 'tin-voice', params: { voice: 'sine-pad', sub: 0, level: 0.8 } },
    { type: 'halo', params: { decay: 6, mix: 0.4, damping: 0.4, shimmer: 0, shimmer_amount: 0.5 } },
    { type: 'output', params: { volume: 0.3 } },
  ],
  connections: [
    { from: { key: 'hex-keyboard', port: 'note_data' }, to: { key: 'tin-voice', port: 'note_in' } },
    { from: { key: 'tin-voice', port: 'audio_out' }, to: { key: 'halo', port: 'audio_in' } },
    { from: { key: 'halo', port: 'audio_out' }, to: { key: 'output', port: 'audio_in' } },
  ],
};

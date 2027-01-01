import type { Starter } from './types.js';

/** Bowed strings through a worn tape and a long tail. */
export const duet: Starter = {
  id: 'duet',
  name: 'Duet',
  description: 'Three strings under your fingers. Made for a phone.',
  modules: [
    { type: 'duet', params: { root: 2, octave: 3, intonation: 0.5, vibrato: 0, level: 0.8 } },
    { type: 'tape-wear', params: { wear: 0.45 } },
    { type: 'shimmer', params: { decay: 8, mix: 0.45, damping: 0.55, octave: 0, octave_amount: 0.4 } },
    { type: 'output', params: { volume: 0.8 } },
  ],
  connections: [
    { from: { key: 'duet', port: 'audio_out' }, to: { key: 'tape-wear', port: 'audio_in' } },
    { from: { key: 'tape-wear', port: 'audio_out' }, to: { key: 'shimmer', port: 'audio_in' } },
    { from: { key: 'shimmer', port: 'audio_out' }, to: { key: 'output', port: 'audio_in' } },
  ],
};

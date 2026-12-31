import type { Starter } from './types.js';

/** Bow a drone, freeze it, and solo over your own bed. */
export const duet: Starter = {
  id: 'duet',
  name: 'Duet',
  description: 'Three strings under your fingers. Made for a phone.',
  modules: [
    { type: 'duet', params: { root: 2, octave: 3, intonation: 0.5, vibrato: 0, level: 0.8 } },
    { type: 'x-factor', params: { x: 0.45 } },
    { type: 'freeze', params: { bed_level: 0.7 } },
    { type: 'halo', params: { decay: 8, mix: 0.45, damping: 0.55, shimmer: 0, shimmer_amount: 0.4 } },
    { type: 'output', params: { volume: 0.8 } },
  ],
  connections: [
    { from: { key: 'duet', port: 'audio_out' }, to: { key: 'x-factor', port: 'audio_in' } },
    { from: { key: 'x-factor', port: 'audio_out' }, to: { key: 'freeze', port: 'audio_in' } },
    { from: { key: 'freeze', port: 'audio_out' }, to: { key: 'halo', port: 'audio_in' } },
    { from: { key: 'halo', port: 'audio_out' }, to: { key: 'output', port: 'audio_in' } },
  ],
};

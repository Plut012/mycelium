/**
 * Machines that have been renamed or joined into one. Walls and links that use them
 * open with today's machine instead, set to sound the same. This is the only place
 * that knows the old names. The old code is at the git tag archive/pre-merge.
 */

import type { ParamValue } from '$lib/engine/Parameter.js';
import type { RackState } from '$lib/engine/Rack.js';
import { BUILT } from './room/rooms.js';
import type { Beat } from './echo/engine.js';

type Settings = Record<string, ParamValue>;

interface Successor {
  type: string;
  /** What the old machine started from, for saves that leave something out. */
  was: Settings;
  /** The same sound, in today's settings. */
  now: (was: any) => Settings;
  /** Jacks that have another id now. */
  ports?: Record<string, string>;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/** Two drives with their own voice, each with a switch that is now the far half of Gain. */
const drive = (voice: 'open' | 'warm', low: number, high: number): Successor => ({
  type: 'overdrive',
  was: { volume: 0.6, gain: 0.4, tone: 0.5, presence: 0.3, mode: 'od', gainLevel: 'low', engaged: 1 },
  now: ({ volume, gain, tone, presence, mode, gainLevel, engaged }) => ({
    voice,
    clip: { boost: 'soft', od: 'medium', dist: 'hard' }[mode as string] ?? 'medium',
    gain: Math.sqrt(gainLevel === 'high' ? gain : (gain * (low - 1)) / (high - 1)),
    tone, presence, level: volume, engaged,
  }),
  ports: { volume_cv: 'level_cv' },
});

const BEATS: Beat[] = ['1/4', '1/8d', '1/8', '1/16d', '1/16'];
const PARTS = [1, 0.75, 0.5, 0.375, 0.25];
const SLAPS = [0.06, 0.085, 0.11, 0.135, 0.16];

const successors: Record<string, Successor> = {
  'king-of-tone': drive('open', 8, 30),
  bluesbreaker: drive('warm', 6, 22),

  'rust-bucket': {
    type: 'fuzz',
    was: { volume: 0.7, boost: 1, fuzz: 0, octave: 0 },
    now: ({ volume, ...stages }) => ({ level: volume, ...stages }),
  },

  arp87: {
    type: 'echo',
    was: { level: 0.5, dampen: 0.5, repeats: 0.4, ratio: 2, x: 0.2, program: 'digital', interval: 500, trails: 1, engaged: 1 },
    now: ({ level, dampen, repeats, ratio, x, program, interval, trails, engaged }) => {
      const step = clamp(Math.round(ratio), 0, 4);
      // A slap was one quick repeat, at one of five times of its own
      const slap = program === 'slap';
      return {
        time: slap ? SLAPS[step] : Math.min(interval / 1000, 1 / PARTS[step]), // it never went past a second
        beat: slap ? '1/4' : BEATS[step],
        voice: { analog: 'warm', lofi: 'radio' }[program as string] ?? 'clean',
        repeats: slap ? 0.02 / 1.05 : repeats,
        tone: (dampen * Math.LN10) / Math.log(30),
        wobble: x, dry: 1, wet: level, trails, engaged,
      };
    },
    ports: { x_cv: 'wobble_cv' },
  },
  delay: {
    type: 'echo',
    was: { delayTime: 0.5, feedback: 0.3, mix: 0.5 },
    now: ({ delayTime, feedback, mix }) => ({
      time: delayTime, beat: '1/4', voice: 'clean', repeats: feedback / 1.05, tone: 1, wobble: 0,
      dry: 1 - mix, wet: mix, trails: 1, engaged: 1,
    }),
  },

  hammertone: {
    type: 'room',
    was: { time: 0.4, damp: 0.5, level: 0.35, type: 'hall', tone: 0, engaged: 1 },
    now: ({ time, damp, level, type, tone, engaged }) => {
      const room = type === 'room' ? 'studio' : type === 'plate' ? 'plate' : 'hall';
      const { steep, shortest, longest } = BUILT[room];
      return {
        room,
        decay: ((shortest + (longest - shortest) * time) * 6) / steep,
        damp: 1 - damp, dry: 1, wet: level, dark: tone, engaged,
      };
    },
    ports: { level_cv: 'wet_cv' },
  },
  reverb: {
    type: 'room',
    was: { size: 'medium', decay: 2, mix: 0.35, damping: 0.5 },
    now: ({ size, decay, mix, damping }) => ({
      room: size === 'hall' ? 'vast' : size, decay, damp: damping, dry: 1 - mix, wet: mix / 1.4, dark: 0, engaged: 1,
    }),
  },

  squeezer: { type: 'compressor', was: { sustain: 0.5, level: 0.7, engaged: 1 }, now: (was) => was },
  'x-factor': { type: 'tape-wear', was: { x: 0.3 }, now: ({ x }) => ({ wear: x }) },
  halo: {
    type: 'shimmer',
    was: { decay: 6, mix: 0.5, damping: 0.4, shimmer: 0, shimmer_amount: 0.5 },
    now: ({ shimmer, shimmer_amount, ...same }) => ({ ...same, octave: shimmer, octave_amount: shimmer_amount }),
  },
  euclid: {
    type: 'rhythm',
    was: { tempo: 120, steps: 8, fills: 3, rotate: 0, running: 1 },
    now: ({ fills, rotate, ...same }) => ({ ...same, hits: fills, shift: rotate }),
  },
  bloom: { type: 'arpeggiator', was: { time: 0 }, now: (was) => was },
  monitor: { type: 'scope', was: { fifths: 0 }, now: (was) => was },
};

export const renamedModules = Object.keys(successors);

/** A rack as today's machines would make it. One that uses no old ones comes back as it is. */
export function asToday<T extends Pick<RackState, 'modules' | 'connections'>>(state: T): T {
  const old = new Map(state.modules.filter((m) => Object.hasOwn(successors, m.type)).map((m) => [m.id, successors[m.type]]));
  if (!old.size) return state;
  const end = (at: { moduleId: string; portId: string }) => ({ ...at, portId: old.get(at.moduleId)?.ports?.[at.portId] ?? at.portId });
  return {
    ...state,
    modules: state.modules.map((m) => {
      const to = old.get(m.id);
      return to ? { ...m, type: to.type, parameters: to.now({ ...to.was, ...m.parameters }) } : m;
    }),
    connections: state.connections.map((c) => ({ ...c, from: end(c.from), to: end(c.to) })),
  };
}

/** How each room rings: noise that dies away, shaped by what the sound meets there. No audio nodes. */

export const ROOMS = ['small', 'studio', 'medium', 'large', 'hall', 'vast', 'plate'] as const;
export type RoomName = (typeof ROOMS)[number];

/** Bare rooms end when the sound has crossed them, however slowly it decays. In seconds. */
const BARE: Partial<Record<RoomName, number>> = { small: 0.8, medium: 1.5, large: 3, vast: 5 };

/** Built rooms last as long as their decay. `steep` is how far they fall in all, in powers of e. */
export const BUILT = {
  hall: { steep: 6, shortest: 0.6, longest: 6 },
  studio: { steep: 8, shortest: 0.3, longest: 2.5 },
  plate: { steep: 5.5, shortest: 0.4, longest: 4 },
};

export const isBare = (room: RoomName): boolean => room in BARE;

/** Decay is how long the sound takes to fall by 52 dB, in every room. */
const FALL = 6;

/** One side of a room's answer to a click. */
export function ring(room: RoomName, decay: number, damp: number, sampleRate: number): Float32Array<ArrayBuffer> {
  return isBare(room) ? bare(BARE[room]!, decay, damp, sampleRate) : built(room as keyof typeof BUILT, decay, damp, sampleRate);
}

function bare(seconds: number, decay: number, damp: number, sampleRate: number): Float32Array<ArrayBuffer> {
  const data = new Float32Array(Math.floor(sampleRate * seconds));
  for (let i = 0; i < data.length; i++) {
    const level = Math.exp((-i / sampleRate) * (FALL / decay));
    const noise = Math.random() * 2 - 1;
    data[i] = (i ? noise * (1 - damp) + data[i - 1] * damp : noise) * level;
  }
  return data;
}

function built(room: keyof typeof BUILT, decay: number, damp: number, sampleRate: number): Float32Array<ArrayBuffer> {
  const { steep, shortest, longest } = BUILT[room];
  const seconds = (decay * steep) / FALL;
  const data = new Float32Array(Math.max(1, Math.floor(sampleRate * seconds)));
  /** A plate keeps less of its low end the longer it rings, so big chords stay clear. */
  const lowCut = 0.02 + 0.12 * Math.max(0, Math.min(1, (seconds - shortest) / (longest - shortest)));
  let dulled = 0;
  let before = 0;
  let low = 0;

  for (let i = 0; i < data.length; i++) {
    const t = i / sampleRate;
    const along = t / seconds;
    let noise = Math.random() * 2 - 1;
    let level = Math.exp(-steep * along);

    if (room === 'hall') {
      level *= Math.min(1, t / 0.025); // it swells for a moment first
    } else if (room === 'studio') {
      if (t < 0.045 && Math.random() < 0.004) noise *= 6; // the nearest walls
      noise += 0.15 * Math.sin(2 * Math.PI * 90 * t) * Math.exp(-20 * t); // and a thump from the floor
    } else {
      const bright = noise - before * 0.6;
      before = noise;
      noise = bright * 1.4;
    }

    // The highs die first, and more so further along
    const keep = 0.85 * damp * Math.min(1, 0.35 + along * 1.3);
    dulled = noise * level * (1 - keep) + dulled * keep;
    if (room === 'plate') low += lowCut * (dulled - low);
    data[i] = dulled - low;
  }
  return data;
}

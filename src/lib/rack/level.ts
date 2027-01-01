/** Reading a VU meter from real sound. */

/** The level that reads 0 VU, as RMS. -18 dBFS is the usual studio choice. */
const ZERO_VU = 10 ** (-18 / 20);
const FULL_SCALE = 10 ** (3 / 20); // +3 VU

export function rms(samples: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return samples.length ? Math.sqrt(sum / samples.length) : 0;
}

/** Where a VU mark is printed, from 0 (rest) to 1 (+3). The scale is even in voltage, not in dB. */
export function vuMark(vu: number): number {
  return 10 ** (vu / 20) / FULL_SCALE;
}

/** How far the needle is pushed by a sound this loud. */
export function needleFor(level: number): number {
  return level / ZERO_VU / FULL_SCALE;
}

/** Where a slow control signal stands. */
export function mean(samples: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i];
  return samples.length ? sum / samples.length : 0;
}

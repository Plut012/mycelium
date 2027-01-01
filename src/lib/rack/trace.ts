/** Holding a wave still to look at, as an oscilloscope does. */

/** How many turns of the wave to show. */
const TURNS = 2.5;
/** The closest it looks, in samples. */
const CLOSEST = 24;

/** Where the wave rises through zero, between samples. It has to have been well below first. */
function* rises(samples: ArrayLike<number>): Generator<number> {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  if (peak < 1e-4) return;
  let armed = false;
  for (let i = 1; i < samples.length; i++) {
    if (samples[i - 1] < -peak * 0.15) armed = true;
    if (!armed || samples[i - 1] >= 0 || samples[i] < 0) continue;
    armed = false;
    yield i - samples[i] / (samples[i] - samples[i - 1]);
  }
}

/**
 * The wave's height at evenly spaced points, starting where it rises through zero
 * so that it stands still. Shows a few turns of it, or a fixed number of samples.
 */
export function steadyWave(samples: ArrayLike<number>, points: number, span?: number): number[] {
  const crossings = rises(samples);
  const start: number = crossings.next().value ?? 0;
  const next: number | undefined = span ? undefined : crossings.next().value;
  const end = samples.length - 1;
  const wanted = span ?? (next === undefined ? end : Math.max(CLOSEST, TURNS * (next - start)));
  const shown = Math.min(wanted, end - start);
  return Array.from({ length: points }, (_, i) => {
    const at = start + (shown * i) / (points - 1);
    const before = Math.min(end - 1, Math.floor(at));
    return samples[before] + (samples[before + 1] - samples[before]) * (at - before);
  });
}

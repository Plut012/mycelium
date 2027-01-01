import { describe, expect, it } from 'vitest';
import { steadyWave } from '$lib/rack/trace.js';

const wave = (period: number, phase: number, length = 2048) =>
  Array.from({ length }, (_, i) => Math.sin((2 * Math.PI * i) / period + phase));

describe('a steady wave', () => {
  it('looks the same wherever the wave had got to', () => {
    const first = steadyWave(wave(100, 0.3), 50);
    steadyWave(wave(100, 4), 50).forEach((y, i) => expect(y).toBeCloseTo(first[i], 1));
    expect(first[0]).toBeCloseTo(0, 2);
    expect(first[1]).toBeGreaterThan(0);
  });

  it('shows a few turns at any pitch, or a fixed length', () => {
    const turns = (ys: number[]) => ys.filter((y, i) => i > 1 && ys[i - 1] < 0 && y >= 0).length;
    for (const period of [30, 200, 700]) expect(turns(steadyWave(wave(period, 1), 200)), `${period}`).toBe(2);
    expect(turns(steadyWave(wave(50, 1), 400, 1024))).toBeGreaterThan(15);
  });

  it('copes with silence, and with less than one turn', () => {
    expect(steadyWave(new Float32Array(256), 10)).toEqual(Array(10).fill(0));
    expect(steadyWave(wave(9000, 1), 10).every(Number.isFinite)).toBe(true);
  });
});

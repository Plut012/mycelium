import { describe, expect, it } from 'vitest';
import { catchMark, dialMarks, marksPassed, placeOf, printed, valueAt } from '$lib/rack/scale.js';

/** The numbers printed around a dial. */
const numbers = (min: number, max: number, step?: number) =>
  dialMarks(min, max, step).filter((m) => m.long).map((m) => printed(m.value, max));

describe('a dial', () => {
  it.each([
    ['a share', 0, 1, undefined, ['0', '.5', '1']],
    ['decay, in seconds', 1, 20, undefined, ['1', '5', '10', '15', '20']],
    ['attack, from a hair above 0', 0.001, 1, undefined, ['0', '.5', '1']],
    ['release', 0.01, 3, undefined, ['0', '1', '2', '3']],
    ['octaves', 2, 5, 1, ['2', '3', '4', '5']],
  ])('is numbered for %s', (_, min, max, step, expected) => {
    expect(numbers(min, max, step)).toEqual(expected);
  });

  it('marks every step, and nothing between', () => {
    expect(dialMarks(0, 11, 1)).toHaveLength(12);
  });

  it('keeps its marks in range, in order and apart, whatever the range', () => {
    for (const [min, max] of [[0, 1], [1, 20], [0.001, 1], [20, 20000], [-24, 24], [0.05, 0.9]]) {
      const values = dialMarks(min, max).map((m) => m.value);
      expect([values[0], values.at(-1)]).toEqual([min, max]);
      values.slice(1).forEach((v, i) => expect(v - values[i]).toBeGreaterThan((max - min) / 100));
    }
  });

  it('catches on a mark that is close, and leaves the rest alone', () => {
    const marks = dialMarks(1, 20);
    const near = (value: number) => (mark: number) => Math.abs(mark - value) <= 0.2;
    expect(catchMark(5.1, marks, near(5.1))).toBe(5);
    expect(catchMark(5.5, marks, near(5.5))).toBe(5.5);
    expect(marksPassed(5, marks) - marksPassed(4.9, marks)).toBe(1);
  });

  it('gives every doubling the same room on a log taper', () => {
    const at = (hz: number) => placeOf(hz, 20, 20000, 'log');
    expect(at(880) - at(440)).toBeCloseTo(at(200) - at(100));
    expect([at(20), at(20000)]).toEqual([0, 1]);
    for (const taper of ['even', 'log'] as const) {
      expect(valueAt(placeOf(440, 20, 20000, taper), 20, 20000, taper)).toBeCloseTo(440);
      expect([valueAt(0, 20, 20000, taper), valueAt(1, 20, 20000, taper)]).toEqual([20, 20000]);
    }
  });

  it.each([
    ['pitch', 20, 20000, ['20', '50', '100', '200', '500', '1k', '2k', '5k', '10k', '20k']],
    ['speed', 0.01, 20, ['.01', '.02', '.05', '.1', '.2', '.5', '1', '2', '5', '10', '20']],
  ])('is numbered for %s on a log taper', (_, min, max, expected) => {
    const marks = dialMarks(min, max, undefined, 'log').filter((m) => m.long);
    expect(marks.map((m) => printed(m.value, max, 'log'))).toEqual(expected);
  });
});

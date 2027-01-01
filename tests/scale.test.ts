import { describe, expect, it } from 'vitest';
import { catchMark, dialMarks, marksPassed, printed } from '$lib/rack/scale.js';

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
    expect(catchMark(5.1, marks, 0.2)).toBe(5);
    expect(catchMark(5.5, marks, 0.2)).toBe(5.5);
    expect(marksPassed(5, marks) - marksPassed(4.9, marks)).toBe(1);
  });
});

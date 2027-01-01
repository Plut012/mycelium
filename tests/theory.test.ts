import { expect, it } from 'vitest';
import { hexesAt } from '$lib/music/hexes.js';
import { identifyChord } from '$lib/music/theory.js';

it('names a pair of notes only when there are two', () => {
  expect(identifyChord([62, 66])).toBe('D (maj 3rd)');
  expect(identifyChord([62, 65, 66])).toBeNull();
  expect(identifyChord([62, 66, 69])).toBe('Dmaj');
});

it('lays hexagons out a major third across and a minor third down', () => {
  const [home, right, below] = hexesAt([{ q: 0, r: 0 }, { q: 1, r: 0, key: 'W' }, { q: 0, r: 1 }], 4);
  expect(home).toMatchObject({ midi: 60, note: 'C', octave: 4, natural: true });
  expect(right).toMatchObject({ midi: 64, note: 'E', key: 'W' });
  expect(below).toMatchObject({ midi: 63, note: 'D#', natural: false });
  expect(hexesAt([{ q: 0, r: 0 }, { q: 20, r: 0 }], 7)).toHaveLength(1); // off the top of the scale
});

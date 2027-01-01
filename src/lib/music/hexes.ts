/** Hexagons where a step right is a major third and a step down a minor third. */

import { midiToName } from './theory.js';

/** Where a hexagon sits: column and row, each row half a hexagon further right. */
export interface HexPlace {
  q: number;
  r: number;
  /** The key that plays it, if one does. */
  key?: string;
}

export interface Hex extends HexPlace {
  midi: number;
  /** Such as C#. */
  note: string;
  octave: number;
  natural: boolean;
}

export function hexesAt(places: HexPlace[], baseOctave: number): Hex[] {
  return places.flatMap((place) => {
    const midi = (baseOctave + 1) * 12 + place.q * 4 + place.r * 3;
    if (midi < 0 || midi > 127) return [];
    const [, note, octave] = midiToName(midi).match(/^(.+?)(-?\d+)$/)!;
    return [{ ...place, midi, note, octave: +octave, natural: note.length === 1 }];
  });
}

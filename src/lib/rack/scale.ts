/** What is printed around a dial, and where it catches. */

export interface Mark {
  value: number;
  /** Long marks carry a number. */
  long: boolean;
}

/**
 * How a range is spread around a dial. `even` gives every value the same room.
 * `log` gives every doubling the same room, as suits pitch and speed.
 */
export type Taper = 'even' | 'log';

/** How far round a value lies, from 0 at one end to 1 at the other. */
export function placeOf(value: number, min: number, max: number, taper: Taper = 'even'): number {
  return taper === 'log' ? Math.log(value / min) / Math.log(max / min) : (value - min) / (max - min);
}

export function valueAt(place: number, min: number, max: number, taper: Taper = 'even'): number {
  if (place <= 0) return min;
  if (place >= 1) return max;
  return taper === 'log' ? min * (max / min) ** place : min + place * (max - min);
}

/** Round numbers a person would print: 1, 2, 5, 10, 20, 50... */
const roundStep = (rough: number) => {
  const power = 10 ** Math.floor(Math.log10(rough));
  return power * [1, 2, 5, 10].find((n) => n * power >= rough * 0.999)!;
};

const tidy = (value: number) => +value.toFixed(6);

/**
 * The marks around a dial. One with steps gets a mark for every step. Any other
 * gets round numbers, with shorter marks between, and a number at each end.
 */
export function dialMarks(min: number, max: number, step?: number, taper: Taper = 'even'): Mark[] {
  const range = max - min;
  if (step) {
    const count = Math.round(range / step);
    return Array.from({ length: count + 1 }, (_, i) => ({ value: tidy(min + i * step), long: true }));
  }

  if (taper === 'log') {
    const marks: Mark[] = [];
    for (let power = 10 ** Math.floor(Math.log10(min)); power <= max; power *= 10) {
      for (const n of [1, 1.5, 2, 3, 4, 5, 7]) {
        const value = +(n * power).toPrecision(6);
        if (value >= min && value <= max) marks.push({ value, long: n === 1 || n === 2 || n === 5 });
      }
    }
    return marks;
  }

  const major = roundStep(range / 4);
  const minor = major / 5;
  const near = range * 0.1;
  const marks = new Map<number, boolean>([[min, true], [max, true]]);
  for (let n = Math.ceil(min / minor - 1e-6); n * minor <= max + 1e-6; n++) {
    const value = tidy(n * minor);
    const fromEnd = Math.min(value - min, max - value);
    if (fromEnd < minor * 0.4) continue; // the end's own mark is there
    marks.set(value, n % 5 === 0 && fromEnd > near);
  }
  return [...marks].map(([value, long]) => ({ value, long })).sort((a, b) => a.value - b.value);
}

/** A number as it is printed: no needless zeros. A range that starts a hair above 0 says 0. */
export function printed(value: number, max: number, taper: Taper = 'even'): string {
  if (value >= 1000) return `${+(value / 1000).toFixed(1)}k`;
  const text = taper === 'log' ? value.toPrecision(2) : value.toFixed(max > 5 ? 0 : 1);
  return String(+text).replace(/^0(?=\.)/, '');
}

/** Pull a value into a mark when it is close to one. Anything between stays reachable. */
export function catchMark(value: number, marks: Mark[], isClose: (mark: number) => boolean): number {
  return marks.find((m) => isClose(m.value))?.value ?? value;
}

/** How many marks lie at or below a value. When this changes, one was crossed. */
export function marksPassed(value: number, marks: Mark[]): number {
  return marks.filter((m) => m.value <= value + 1e-9).length;
}

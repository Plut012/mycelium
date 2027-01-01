/** What is printed around a dial, and where it catches. */

export interface Mark {
  value: number;
  /** Long marks carry a number. */
  long: boolean;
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
export function dialMarks(min: number, max: number, step?: number): Mark[] {
  const range = max - min;
  if (step) {
    const count = Math.round(range / step);
    return Array.from({ length: count + 1 }, (_, i) => ({ value: tidy(min + i * step), long: true }));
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
export function printed(value: number, max: number): string {
  const places = max > 5 ? 0 : 1;
  return String(+value.toFixed(places)).replace(/^0(?=\.)/, '');
}

/** Pull a value into a mark when it is close to one. Anything between stays reachable. */
export function catchMark(value: number, marks: Mark[], grip: number): number {
  return marks.find((m) => Math.abs(m.value - value) <= grip)?.value ?? value;
}

/** How many marks lie at or below a value. When this changes, one was crossed. */
export function marksPassed(value: number, marks: Mark[]): number {
  return marks.filter((m) => m.value <= value + 1e-9).length;
}

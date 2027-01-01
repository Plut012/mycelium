/**
 * Notes, frequencies, intervals and chord names.
 *
 * MIDI note 60 = C4 (middle C). A4 = 69 = 440 Hz.
 */

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Convert MIDI note number to frequency in Hz. */
export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Convert MIDI note number to note name (e.g., 60 -> "C4"). */
export function midiToName(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  const note = NOTE_NAMES[midi % 12];
  return `${note}${octave}`;
}

/** Compute intervals in semitones from the lowest note. */
export function computeIntervals(notes: number[]): number[] {
  if (notes.length === 0) return [];
  const sorted = [...notes].sort((a, b) => a - b);
  const root = sorted[0];
  return sorted.map((n) => n - root);
}

/**
 * Identify a chord from a set of intervals (semitones from root).
 * Returns chord name or null if unrecognized.
 *
 * Keeps it simple — recognizes common triads and seventh chords.
 */
export function identifyChord(notes: number[]): string | null {
  if (notes.length < 2) return null;

  const sorted = [...notes].sort((a, b) => a - b);
  const root = sorted[0];
  const rootName = NOTE_NAMES[root % 12];

  // Normalize to pitch classes relative to root
  const intervals = new Set(sorted.map((n) => ((n - root) % 12 + 12) % 12));

  // Check from most specific (4-note) to least (2-note)
  // Seventh chords
  if (intervals.has(0) && intervals.has(4) && intervals.has(7) && intervals.has(11)) return `${rootName}maj7`;
  if (intervals.has(0) && intervals.has(4) && intervals.has(7) && intervals.has(10)) return `${rootName}7`;
  if (intervals.has(0) && intervals.has(3) && intervals.has(7) && intervals.has(10)) return `${rootName}m7`;
  if (intervals.has(0) && intervals.has(3) && intervals.has(6) && intervals.has(10)) return `${rootName}m7b5`;
  if (intervals.has(0) && intervals.has(3) && intervals.has(6) && intervals.has(9))  return `${rootName}dim7`;

  // Triads
  if (intervals.has(0) && intervals.has(4) && intervals.has(7)) return `${rootName}maj`;
  if (intervals.has(0) && intervals.has(3) && intervals.has(7)) return `${rootName}min`;
  if (intervals.has(0) && intervals.has(3) && intervals.has(6)) return `${rootName}dim`;
  if (intervals.has(0) && intervals.has(4) && intervals.has(8)) return `${rootName}aug`;
  if (intervals.has(0) && intervals.has(5) && intervals.has(7)) return `${rootName}sus4`;
  if (intervals.has(0) && intervals.has(2) && intervals.has(7)) return `${rootName}sus2`;

  // Dyads (intervals), which a third note would make untrue
  if (intervals.size > 2) return null;
  if (intervals.has(0) && intervals.has(7))  return `${rootName}5`;
  if (intervals.has(0) && intervals.has(4))  return `${rootName} (maj 3rd)`;
  if (intervals.has(0) && intervals.has(3))  return `${rootName} (min 3rd)`;
  if (intervals.has(0) && intervals.has(5))  return `${rootName} (4th)`;

  return null;
}

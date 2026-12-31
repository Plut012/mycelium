/** What a note cable carries: every note held right now, and how they relate. */
export interface NoteSpore {
  /** MIDI note numbers, lowest first. Empty means silence. */
  activeNotes: number[];
  frequencies: number[];
  noteNames: string[];
  /** Semitones above the lowest note. */
  intervals: number[];
  chordName: string | null;
}

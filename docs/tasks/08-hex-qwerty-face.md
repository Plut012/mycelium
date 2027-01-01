# 08 Hex Qwerty, on the laptop

**Goal.** The laptop's instrument: a complete face for playing on its keys.

**Read.** `docs/vision/instruments.md`, `docs/vision/travel.md`,
`docs/reference/hex-keys.md`, `src/lib/modules/hex-qwerty/engine.ts`, and
`docs/design.md`.

**Scope**
1. A full-screen face where the keys under your hands map clearly to what's on
   screen, and chords show as shapes.
2. Give the trackpad a job, since the other hand is free: a held, continuous
   expression such as brightness or swell **(proposed)**. A web page sees one
   pointer, not separate fingers.
3. Everything reachable from the keys: octave, sustain, and leaving. The space bar
   is the sustain pedal: notes ring while it's down **(proposed)**.
4. Many laptop keyboards drop some three- and four-key combinations. Check the
   common chord shapes on the user's own laptop and note any that fail.
5. At most three sound controls on the face. Add it to the showcase.

**Out.** A touch version, piano or guitar layouts, MIDI.

**Uses**
```ts
interface FaceProps { engines; signal; openPatch }        // from 06
// Starter keys (03): 'hex-qwerty', 'sampler', 'shimmer'
// src/lib/modules/hex-qwerty/engine.ts
QWERTY_HEX_LAYOUT; cellToMidi; QwertyHexEngine.getActiveNotes(): number[];
```

**Done when.** The user has played it for ten minutes on their laptop without
wanting to open the rack.

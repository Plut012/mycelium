# 07 Duet and Hex Keys, on the phone

**Goal.** The first complete instruments: two touch instruments with faces of
their own. Duet first; it is the user's favourite so far.

**Read.** `docs/vision/instruments.md`, `docs/vision/travel.md`,
`docs/reference/duet.md` for how the strings should feel,
`docs/reference/hex-keys.md` for the layout, and `docs/design.md`. If that last
one doesn't exist, settle the look with the user first (the `design` skill).

**Scope**
1. **Duet:** one full-screen scene around the strings, with a freeze gesture so
   you can hold a drone and solo over it. The held layer stays visible as
   something living in the scene.
2. Play gate with the user on a real phone before starting Hex Keys.
3. **Hex Keys:** the same care, its own look. Chord shapes should be something
   you can see as well as feel.
4. Keep the current touch behaviour; the feel is already right. Both have a
   full-screen mode today that these faces replace.
5. At most three sound controls on a face. The rest live in the patch.
6. Add both to the showcase.

**Out.** Laptop controls for either, new audio modules, the parked Duet ideas.

**Uses**
```ts
interface FaceProps { engines; signal; openPatch }        // from 06
// Starter keys (03): 'duet', 'hex-keyboard', 'x-factor', 'freeze', 'halo'
// DuetEngine; pos and bend follow the ranges Duet's Module.svelte passes today
stringOn(index: number, pos: number, bend: number): void;
stringMove(index: number, pos: number, bend: number): void;
stringOff(index: number): void;
releaseAll(): void;
getStringStates(): { active: boolean; pos: number; noteName: string; cents: number }[];
getScaleMarks(): { string: number; pos: number; weight: number; quarter: boolean }[];
// HexKeyboardEngine
noteOn(midi: number): void; noteOff(midi: number): void; getActiveNotes(): number[];
// Freeze
setParameter('freeze', 0 | 1); isFrozen(): boolean;
```

**Done when.** The user has played each for ten minutes on their phone and
prefers it to the rack.

# 07 Chamber's face

**Goal.** The first complete instrument: bow a drone, freeze it, solo over it.
Choosing Chamber is **(proposed)**; confirm before starting.

**Read.** `docs/vision/instruments.md`, `docs/vision/travel.md`,
`docs/reference/duet.md` for how the strings should feel, and `docs/design.md`.
If that last one doesn't exist, settle the look with the user first (the
`design` skill).

**Scope**
1. One full-screen scene showing both Duets' strings, bass and lead, with a
   clear freeze gesture for each of the two layers.
2. **Phone:** touch, as Duet plays now, with bass and lead both reachable.
3. **Laptop:** trackpad position for pitch, held keys to choose and bow a
   string, keys for freeze. Duet has no key controls today. Propose two schemes
   and let the user play both.
4. Frozen layers stay visible as something living in the scene.
5. At most three sound controls on the face. The rest live in the patch.
6. Add it to the showcase.

**Out.** New audio modules, other faces, the parked Duet ideas.

**Uses**
```ts
interface FaceProps { engines; signal; openPatch }        // from 06
// Preset keys: 'duet-bass', 'duet-lead', 'freeze1', 'freeze2', 'halo', 'x-factor'
// DuetEngine; pos and bend follow the ranges Duet's Module.svelte passes today
stringOn(index: number, pos: number, bend: number): void;
stringMove(index: number, pos: number, bend: number): void;
stringOff(index: number): void;
releaseAll(): void;
getStringStates(): { active: boolean; pos: number; noteName: string; cents: number }[];
getScaleMarks(): { string: number; pos: number; weight: number; quarter: boolean }[];
// Freeze: setParameter('freeze', 0 | 1), setParameter('bed_level', 0..1), isFrozen()
```

**Done when.** The user has played it for ten minutes on each device and
prefers it to the rack.

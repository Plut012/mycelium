# 07 Chamber's face

**Goal.** The first complete instrument: bow a drone, freeze it, solo over it.
It comes first because Duet is the user's favourite instrument so far.

**Read.** `docs/vision/instruments.md`, `docs/vision/travel.md`,
`docs/reference/duet.md` for how the strings should feel, and `docs/design.md`.
If that last one doesn't exist, settle the look with the user first (the
`design` skill).

**Scope**
1. One full-screen scene showing both Duets' strings, bass and lead, with a
   clear freeze gesture for each of the two layers.
2. **Phone:** touch, as Duet plays now, with bass and lead both reachable.
3. **Laptop:** a control scheme of its own, not touch translated to a mouse.
   Today Duet needs a press and drag, one string at a time. Prototype both of
   these first, rough, and let the user play them **(proposed)**:
   - **Bow:** one hand holds hex-style keys for pitch; the other strokes the
     trackpad, and stroke speed is loudness. This needs a bow-level control
     added to `DuetEngine`, plus glides between keys.
   - **Slide:** the trackpad finger is the position on the string, with no
     press needed; held keys choose the string and sound it.
   A web page sees one trackpad pointer, not separate fingers, so neither may
   rely on multi-touch.
4. Frozen layers stay visible as something living in the scene.
5. At most three sound controls on the face. The rest live in the patch.
6. Add it to the showcase.

**Out.** New audio modules (extending Duet for the bow is fine), other faces, the parked Duet ideas.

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

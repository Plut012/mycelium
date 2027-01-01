# 12 The wall

**Goal.** The real rack becomes the peg wall from `docs/design.md`, with every
machine the three starters use in the new look.

**Read.** `docs/design.md`, `docs/vision/instruments.md`, `docs/architecture.md`,
`src/lib/ui/machine/`, `src/lib/showcase/`, `src/lib/rack/motion.ts`.

**Scope**
1. **Wall:** the rack canvas is the board, its holes one per grid cell. A machine
   in the hand lifts off (longer shadow) and settles onto the nearest holes.
2. **Boards:** navy and cream replace the three old themes. Navy is the default,
   and the choice is remembered. Saves with an old theme open on navy.
3. **Machines for the starters:** Duet, Hex Keys, Hex Qwerty, Tin Voice, Sampler,
   X-Factor, Halo, Output. Each becomes a plate with its own enamel and
   pattern, from the shared parts. Halo moves from the showcase into its module,
   and the showcase then uses that.
4. **Sizes:** give each machine the room it needs, in whole cells, and update its
   manifest. Saves from before this would overlap, so tidy them as they open.
5. **Jacks** along the bottom edge: in left, out right, then control and note
   jacks between. Plugs take the cable's colour.
6. **Cables** in front, in the cable colours, woven, with a shadow. Limit the sag
   so a long one doesn't leave the screen. Selecting, unplugging and the click
   rules from 02 stay as they are. Cables over a held control fade **(proposed)**.
7. **Mains:** audio on and off is a real switch with a lamp. Playing an
   instrument turns it on. With the mains off, lamps and meters are dark.
8. **Header, module list, dialogs, notices, starter picker** get the same type,
   colours and line, kept quiet: the machines are the show.
9. **Phone:** opening a starter shows its instrument at a size you can play and
   turn knobs on, with a control to see the whole wall and back.
10. Duet's and Hex Keys' full-screen PLAY views keep working as they are; 06 and
    07 replace them.
11. Remove the dusk scene. The `/showcase` page sits on the board.
12. Archive Freeze (added while building): it was planned for The Tin. Older racks
    open with its neighbours joined.

**Out.** The other modules (13), new sounds, changes to how instruments play.
Until 13 they keep their old panels, and must stay usable on the wall.

**Creates**
```ts
// Footprints in cells, in each manifest: gridWidth, gridHeight
// RackState version 3: positions are for the new sizes; older racks are tidied
// src/lib/themes: exactly 'navy' and 'cream'
// Plate fills its footprint and has a place for jacks on the bottom edge
```

**Uses**
```ts
Dial, BatSwitch, Lever, Needle, Lamp, Jack, Plate      // src/lib/ui/machine
engine.getParameter / setParameter; getAnalyserNode()  // ModuleEngine
arrange(modules, connections); loadStarter(starter)    // 03
```

**Done when.** All three starters open looking like the agreed sketch, and every
control on their machines works, saves and reloads, by mouse and by touch.
Nothing on a machine is decoration: every dial, lamp and needle is true.

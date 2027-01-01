# 13 Every machine

**Goal.** The remaining modules join the wall, and the old look is gone.

**Read.** `docs/design.md`, `docs/architecture.md`, `src/lib/ui/machine/`, and two
finished machines from 12 as examples.

**Scope**
1. Convert the rest: Oscillator, Audio In, Euclid, Filter, Delay, Reverb, Gain,
   LFO, Envelope, Bloom, Monitor, and the pedals Squeezer, King of Tone,
   Bluesbreaker, Rust Bucket, Wah, ARP-87, Hammertone.
2. Each has its own enamel and pattern. Related machines should look related; no
   two should be mistaken for each other.
3. Pedals are stomp boxes: a heavy footswitch, and a lamp that is lit when it's
   engaged. Wah keeps its treadle, as a part with weight. ARP-87's hold for
   runaway becomes a `Lever` that springs back when released **(proposed)**.
4. Where a machine changes something you can measure, show that: Squeezer's gain
   reduction, Envelope's shape, LFO's swing.
5. New shared parts go in `src/lib/ui/machine/`. Add a showcase exhibit listing
   every machine, filled from the registry, so new ones appear by themselves.
6. Delete the old panel, knob, toggle, footswitch and display components, and
   `oldPanels` in `src/lib/themes/shared.ts`.
7. Sizes change again, so raise `RackState.version`; older racks are tidied as they
   open. Squeezer and ARP-87 were widened in 12 only to show their OUT jacks.

**Out.** New sounds or parameters, renaming the pedals (11).

**Uses**
```ts
Dial, BatSwitch, Lever, Needle, Lamp, Plate, PushKeys, PushButton, Readout  // src/lib/ui/machine
engine.getParameter / setParameter; getAnalyserNode()  // ModuleEngine
```

**Done when.** Every module is in the new look, its controls work, save and
reload, and nothing from the old look is left in the code.

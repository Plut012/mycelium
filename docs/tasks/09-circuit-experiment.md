# 09 Real circuits: drive, then boost

**Goal.** Find out whether simulating a circuit from part values helps build a
real pedal. This is an experiment with a decision at the end.

**Read.** `docs/vision/circuits.md`, `src/lib/modules/rust-bucket/engine.ts`
(an existing AudioWorklet module).

**Which circuits.** The user is building boost, drive and fuzz pedals. Do two
stages, in this order:
1. **Drive:** series resistor, capacitor to ground, and two back-to-back diodes
   to ground. The simplest real clipping stage, and it proves the solver.
2. **Boost:** one transistor gain stage, driven from clean into breakup. Fuzz is
   built from the same part, so this shows whether fuzz is within reach.

Ask for the schematic and part values of one they have built, and use those
where they fit. Stop after stage 1 if it doesn't match.

**Scope**
1. One hardcoded module per stage, `clipper` and `transistor-boost`, computed
   per sample from part values in an AudioWorklet. Compare approaches (direct nodal solve, wave digital filters)
   and choose the simplest that is accurate. Research current practice first.
2. Controls for the real parts, in real units: resistors, capacitors, diode type
   (silicon, germanium, LED), and transistor gain and supply voltage.
3. Oversample enough that aliasing isn't audible.
4. An offline test comparing output with a reference: a SPICE run of the same
   circuit, or recordings of the user's real one.
5. Measure how much of the audio budget it uses.
6. Write `docs/reference/circuit-experiment.md`: what matched, what didn't, the
   cost, and a recommendation to continue or stop.

**Out.** A schematic editor, netlist import, a full fuzz. If both stages work,
a two-transistor fuzz is the natural next task.

**Creates.** Module `clipper`: ports `audio_in`, `audio_out`; parameters
`resistance`, `capacitance`, `diode`, `level`. Module `transistor-boost`: the
same ports; parameters named after its parts.

**Uses**
```ts
abstract class ModuleEngine { create; destroy; applyParameter; getAnalyserNode }  // 01
```

**Done when.** The user has compared it with the real circuit and decided.

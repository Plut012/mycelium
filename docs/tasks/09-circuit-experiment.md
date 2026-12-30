# 09 One real circuit

**Goal.** Find out whether simulating a circuit from part values helps build a
real pedal. This is an experiment with a decision at the end.

**Read.** `docs/vision/circuits.md`, `src/lib/modules/rust-bucket/engine.ts`
(an existing AudioWorklet module).

**Before starting.** Ask the user which pedal they are building and use its
clipping stage. Otherwise: series resistor, capacitor to ground, and two
back-to-back diodes to ground.

**Scope**
1. One hardcoded module, `clipper`, computed per sample from part values in an
   AudioWorklet. Compare approaches (direct nodal solve, wave digital filters)
   and choose the simplest that is accurate. Research current practice first.
2. Controls for the real parts: resistor, capacitor and diode type (silicon,
   germanium, LED), in real units.
3. Oversample enough that aliasing isn't audible.
4. An offline test comparing output with a reference: a SPICE run of the same
   circuit, or recordings of the user's real one.
5. Measure how much of the audio budget it uses.
6. Write `docs/reference/circuit-experiment.md`: what matched, what didn't, the
   cost, and a recommendation to continue or stop.

**Out.** A schematic editor, netlist import, op-amps, transistors.

**Creates.** Module `clipper`: ports `audio_in`, `audio_out`; parameters
`resistance`, `capacitance`, `diode`, `level`.

**Uses**
```ts
abstract class ModuleEngine { create; destroy; applyParameter; getAnalyserNode }  // 01
```

**Done when.** The user has compared it with the real circuit and decided.

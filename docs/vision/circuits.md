# Circuits

Hear a pedal before you solder it. Read with [the vision](../vision.md).

This is an experiment. It continues only if the first proof convinces you.

**Rules**
- A circuit is a module like any other: audio in, audio out, knobs.
- It computes component behaviour from real part values. Today's pedals imitate
  a sound; this predicts one.
- It runs in an AudioWorklet, per sample, in real time.
- No schematic editor until a hardcoded circuit has proved useful.

**How it should feel.** Swapping a capacitor and hearing the difference, with
the guitar still in your hands.

**What great looks like.** You choose part values in Mycelium, build the pedal,
and it behaves as you expected.

**What would ruin it**
- Becoming a second product that starves the instruments.
- Plausible sound that doesn't match the hardware.
- Too slow to run beside the rest of a patch.

**Connects to.** Sits in Patching as a module. Relies on Travel for clean
guitar input.

**Smallest first proof.** It works when one clipping stage, with the real part
values, sounds and measures close to the one on your breadboard.

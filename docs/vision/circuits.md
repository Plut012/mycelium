# Circuits

Hear a pedal before you solder it. Read with [the vision](../vision.md).

This is an experiment. It continues only if the first proof convinces you.

The focus is dirt pedals: boost, drive and fuzz. They share a few stages, so a
small set of building blocks covers all three.

| Pedal | The stage that makes it |
|---|---|
| Drive | Diodes clipping, often around an op-amp |
| Boost | One transistor or op-amp stage, mostly clean gain |
| Fuzz | Transistors pushed hard, often two feeding back on each other |

**Rules**
- A circuit is a module like any other: audio in, audio out, knobs.
- It computes component behaviour from real part values. Today's Overdrive and Fuzz imitate
  a sound; this predicts one.
- It runs in an AudioWorklet, per sample, in real time.
- No schematic editor until a hardcoded circuit has proved useful.

**How it should feel.** Swapping a capacitor and hearing the difference, with
the guitar still in your hands.

**What great looks like.** You choose part values in Mycelium, build the pedal,
and it behaves as you expected.

**What would ruin it**
- Ignoring what surrounds the circuit. Many fuzzes change with the guitar's
  pickups and volume knob, and a clean interface input hides that.
- Becoming a second product that starves the instruments.
- Plausible sound that doesn't match the hardware.
- Too slow to run beside the rest of a patch.

**Connects to.** Sits in Patching as a module. Relies on Travel for clean
guitar input.

**Smallest first proof.** It works when one clipping stage, with the real part
values, sounds and measures close to the one on your breadboard.

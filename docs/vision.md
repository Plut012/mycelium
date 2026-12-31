# Mycelium

**A travelling music studio in a browser. Build a signal path, give it a face,
and play it on whatever you have with you.**

Anything marked **(proposed)** hasn't been agreed yet.

## The feeling

Your instruments are at home and you still want to play. You open a laptop or
pick up a phone, and within seconds something warm and responsive is under your
fingers. It feels like an instrument you own, not a tool you operate.

**The core moment (proposed):** on a train with no signal, you open Mycelium,
choose an instrument, and are lost in playing it ten seconds later.

## One perfect run (proposed)

You open the app offline and pick Duet. Its own scene fills the screen, not
a rack of panels. You bow a low drone, freeze it, and solo over the top while
the visuals move with the sound. You wish the tail were darker, so you flip to
the patch behind it, drop a filter into the cable before the reverb, and turn
one knob. You flip back, keep playing, and save it under a new name. At home
the next day it opens exactly as you left it.

## The test (proposed)

*Does this help me make music I love when my instruments aren't with me?*

## Three layers

1. **Patch**: the audio path, built from modules and cables in the rack.
2. **Instrument**: a saved patch plus a custom visual face. This is what
   people open, play and share.
3. **Circuit**: later, a module whose insides are a circuit you designed.

## Native to the device

An instrument starts from what your hands can do on a laptop or a phone, and is
shaped around that. It doesn't squeeze an existing instrument onto keys. Duet
and Hex Qwerty get this right; the piano and guitar mappings don't.

## The instruments

| Instrument | Made for | Played by |
|---|---|---|
| **Duet** | Phone | Sliding fingers along strings |
| **Hex Keys** | Phone | Touching chord shapes |
| **Hex Qwerty** | Laptop | The same shapes, on the keys |

These three get all the care. A fourth has to be as good as Duet to join them.
Other modules stay as parts for building patches.

## What it isn't

- A library of presets.

- A set of imitation pianos and guitars.
- A DAW, a plugin host, or a music player.
- A simulation of The Tin hardware. That project is over; its modules stay for
  their sound.
- A backend service. It runs entirely in the browser, with no accounts.
- A general circuit-design tool. Circuits earn their place by helping build
  real pedals, or they stay out.

## Technical shape

- **SvelteKit + TypeScript, static build:** hosts anywhere, installs on a phone.
- **Web Audio graph:** native nodes first; AudioWorklet where they can't do it.
- **Module = manifest + engine + UI:** adding one never touches the core.
- **Behaviour apart from looks:** the visuals will be overhauled soon, and more
  than once. Anything that looks a certain way can be replaced without touching
  how it works.
- **IndexedDB and URL hashes:** saving and sharing with no server.
- **Phone and laptop are equals.** Each has instruments made for it.

## Critical parts

| Part | Lives or dies on |
|---|---|
| [Patching](vision/patching.md) (first) | Trust: what you hear, see and save are the same thing |
| [Instruments](vision/instruments.md) | A face you want to play, not a skin over knobs |
| [Travel](vision/travel.md) | Working with no network, on the device you have |
| [Circuits](vision/circuits.md) | Sounding close enough to a real boost, drive or fuzz to guide a build |

Patching comes first because instruments are saved patches: if a patch can't be
trusted, nothing built on it can be.

## Open questions

- What feels most disorganised when building a path?
- Do the piano and guitar mappings go, or stay as plain utilities?
- What would you sell: crafted instruments, a hosted version, something else?
- Which licence? It affects what can be sold later.
- Which outside instruments, apps or visuals set the bar? Only Mycelium's own
  are in [the notes](inspiration/notes.md) so far.

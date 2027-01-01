# Showcase

One page for looking at and playing with parts of Mycelium on their own. It runs
the real engines and the real parts. Open `/showcase`; each exhibit has its own
link.

| Exhibit | What to do, and notice | What you can change |
|---|---|---|
| [`#shimmer`](../src/lib/showcase/Shimmer.svelte) | Bow a Duet string, let go, and throw Shimmer's Octave up switch while the tail rings. The lamp lights with the switch, and the needle falls only as the sound does. Turn the mains off and everything goes dark. | Every control on Duet and Shimmer, and the board |
| [`#controls`](../src/lib/showcase/Controls.svelte) | Every part a hand can move, side by side. Turn a round knob, then a pointer: one glides, the other resists and drops into a setting. Press a printed setting, or scroll. Throw the switches slowly and fast, and let go halfway. Lift the red cover, throw what's under it, and shut it again. | Every control. They're set to nothing in particular |
| [`#machines`](../src/lib/showcase/Machines.svelte) | Switch the mains on and try anything: throw Fuzz's knife switch, lift Echo's red cover, rock the Wah. A plucked note runs unheard through each machine that takes sound, so its meters have something to read. | Every control on every machine, and the board. It's filled from the registry, so new machines appear by themselves |

To add one, write a component and list it in `src/lib/showcase/index.ts`. How
heavy parts feel is set in `FEEL` in `src/lib/rack/motion.ts`.

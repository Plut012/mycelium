# Showcase

One page for looking at and playing with parts of Mycelium on their own. It runs
the real engines and the real parts. Open `/showcase`; each exhibit has its own
link.

| Exhibit | What to do, and notice | What you can change |
|---|---|---|
| [`#shimmer`](../src/lib/showcase/Shimmer.svelte) | Bow a Duet string, let go, and throw Halo's Shimmer switch while the tail rings. The lamp lights with the switch, and the needle falls only as the sound does. Turn the mains off and everything goes dark. | Every control on Duet and Halo, and the board |
| [`#machines`](../src/lib/showcase/Machines.svelte) | Switch the mains on and try anything: stamp on a footswitch, hold ARP-87's lever, rock the Wah. A plucked note runs unheard through each machine that takes sound, so its meters have something to read. | Every control on every machine, and the board. It's filled from the registry, so new machines appear by themselves |

To add one, write a component and list it in `src/lib/showcase/index.ts`. How
heavy parts feel is set in `FEEL` in `src/lib/rack/motion.ts`.

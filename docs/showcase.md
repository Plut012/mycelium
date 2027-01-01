# Showcase

One page for looking at and playing with parts of Mycelium on their own. It runs
the real engines and the real parts. Open `/showcase`; each exhibit has its own
link.

| Exhibit | What to do, and notice | What you can change |
|---|---|---|
| [`#shimmer`](../src/lib/showcase/Shimmer.svelte) | Bow a Duet string, let go, and throw Halo's Shimmer switch while the tail rings. The lamp lights with the switch, and the needle falls only as the sound does. Turn the mains off and everything goes dark. | Every control on Duet and Halo, and the board |

To add one, write a component and list it in `src/lib/showcase/index.ts`. How
heavy parts feel is set in `FEEL` in `src/lib/rack/motion.ts`.

# Showcase

One page for looking at and playing with parts of Mycelium on their own. It runs
the real engines and the real parts. Open `/showcase`; each exhibit has its own
link.

| Exhibit | What to do, and notice | What you can change |
|---|---|---|
| [`#freeze`](../src/lib/showcase/FreezeLever.svelte) | Hold the string, pull the lever, let go. The needles keep moving because the sound does. Turn the mains off and everything dies. | Every control on Freeze and Halo |

To add one, write a component and list it in `src/lib/showcase/index.ts`. How
heavy parts feel is set in `FEEL` in `src/lib/rack/motion.ts`.

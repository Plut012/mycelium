# Design

The machines, the peg wall, both boards and cables in front are agreed. Anything
marked **(proposed)** isn't. See parts of it working at `/showcase`.

## The vibe

A lab bench in a space-age lounge, around 1962. In front of you, a wall of
machines somebody cared about: bold enamel, turned brass, warm little meters.
It invites you to rearrange it and see what happens. You bought them, you know
their quirks, and they're switched on. It's glamorous and a bit funny, and the sound is serious.

## The two dials

- **Realness:** the machines are entirely sincere. One dry joke per machine at
  most, in the small lettering, never on a control's label.
- **Cartoon:** a little. Flat paint and ink lines, but metal that catches light.

## Three rules

1. **Weight.** Parts move like objects. Knobs trail the hand slightly and catch
   on their marks. Pointers drop into place. A switch falls back unless you pull it past
   the middle, then throws itself and knocks against its stop. The sound never
   waits for the animation.
2. **Truth.** Every dial, lamp and needle shows something real, measured from
   the sound or read from the engine. If it can't be true, leave it off.
3. **Metal is for touching.** What you can move is metal or bakelite with real
   light on it. What you can't is flat paint. You can tell what to grab at once.

## The wall

- A plain peg wall, with no scenery. The holes are the grid, and they're real:
  a machine bolts to the nearest ones.
- Machines go anywhere. Leave gaps, make clusters, or push them flush together
  into a console.
- Two boards, switchable: **navy** and **cream**. On cream, a pale machine needs
  its steel edge and shadow to stand clear.
- Jacks sit along a machine's bottom edge: in on the left, out on the right. The
  nut shows what a jack carries: round for sound, square for control, six-sided
  for notes.
- Cables hang in front of everything, each in its own colour. While a hand is on
  a control, any cable crossing it fades **(proposed)**.
- Along the bottom are seven lab drawers: a painted front, a card in a brass holder,
  a cup to pull. Inside lie the machines themselves, small and switched off.
- Tidy dresses long cables over steel pegs in the board's holes, so they run
  between machines and not across their dials **(proposed)**.

## The sound laboratory

This is the base everything else is built on, so it stays close to reality: parts
and machines you could find in a working lab. Names say what a machine does. Wilder
names and looks belong to themes that come later, on top of this.

**With your hands, not with menus.** Plug, pull, drag, drop, put away. If something
needs a button or a dialog, look first for the gesture. Simple, robust and vibey, in
that order.

**Say it before it happens.** While something is in the hand, the wall shows what
letting go would do: pegs light where a machine would land, a cable runs through the
machine that would go in it, jacks that fit glow and the rest go quiet, and a paper tag
says it in two or three words. Escape puts everything back.

**Undo instead of asking.** Nothing asks "are you sure?". It happens, and a notice
offers it back.

**Shape says how it moves.** You can tell before you touch it.

| Control | Moves | For |
|---|---|---|
| Round knurled knob, brass or steel | Smoothly, catching on its marks | Amounts |
| Pointer knob, ivory bakelite | Resists, then drops into the next setting. Never rests between | Choices |
| Steel paddle on a cast plate, under a big lamp | Thrown, and lands hard | In and out of circuit |
| Little bat switch | Snaps across | Anything else that is on or off |
| Ribbed thumbwheel with a number window **(proposed)** | Clicks from number to number | Counting: steps, hits |
| Push button | Goes in and comes back | Doing something now |

- One dramatic control per machine at most. Fuzz has a knife switch on slate; Echo's
  runaway is under a red safety cover, and shutting the cover stops it. Both are
  **(proposed)**, and take the same settings as a bat switch, so one can go in their place.
- What puts a machine in circuit is the heaviest thing on it. It says In and Out. No
  footswitches, and nothing shaped like a guitar pedal.
- Every setting of a pointer knob is printed. Press the print to go straight there, or
  drag, scroll, or use the arrow keys.

**Same word, same job.** Level is how loud it leaves. Dry and Wet are the sound and what
was made of it. Tone is brighter to the right; Damp is darker. Voice is the character.

## Look

- **Light:** one low sun from the upper left. It stays still when a knob turns.
  Shadows fall long to the lower right.
- **Line:** ink `#17142b` around everything, about 2px.
- **Paint:** each machine has its own enamel in three or four flat shapes cut at
  bold angles, and its own pattern. Tape Wear is a blue slash; Shimmer is sun rays.
  Where it can, the pattern says what the machine does: each of Echo's stripes is
  fainter than the last, and Compressor closes in from both sides.
- **Lettering** is ink on pale enamel and cream on dark, and reads at 4.5:1 or
  better on every shape it crosses.
- **Type:** Jost for lettering, like engraved Futura. Yellowtail for the chrome
  name badge, nowhere else. Both are bundled, so they work offline.

| Role | Colours |
|---|---|
| Ink | `#17142b` |
| Navy board: face, hole, hole rim | `#2a2a57` `#14142f` `#3f3f74` |
| Cream board: face, hole, hole rim | `#eadfc2` `#a3936f` `#f8f0d9` |
| Cables | `#f09bbd` `#5cc4ae` `#f3c862` `#f08a5a` |
| Enamel | teal `#36a898`, pink `#f09bbd`, cream `#f7e0b0`, mustard `#e9a92b`, orange `#e37a3a`, oxblood `#8c2f2b`, blue `#3f49ae`, plum `#7b3a68`, olive `#9aa53c`, tin `#c3d0d4` |
| Metal | brass `#d9a94f`, steel `#b9bcc4` |
| Meters | lit `#ffd98a`, hot zone `#b3202a` |
| Screens | glass `#2b1626`, line `#ffe2a0` |
| Lamps | red `#ff4a35`, amber `#ffae2e`, green `#35d68c` |

## Motion and sound

Movement comes from `src/lib/rack/motion.ts`, so weight is tuned in one place.
A cable's slack swings after its ends, a plug clicks home into a jack, a cable that
comes out falls off the wall, and a drawer knocks at the end of its runners.
Meters warm up with the mains. On phones, every setting and switch taps the
fingertip, harder the heavier it is. Parts make no sound of their own: that space belongs to the music.
Reduced-motion settings are respected.

## Not this

- A painted scene behind the machines.
- The old Ancient Forest look: brown panels, green glow, monospace.
- Neon, glass blur, soft grey cards.
- Photographic rust or grime. Wear belongs in the story, not in a texture.
- Decorative controls, or a meter that only pretends.
- People from the reference pictures. We take their world, not the figures.

## What this changes

Machines are much bigger than the old panels: Shimmer went from 3 × 5 cells to 6 × 7.
A phone shows one or two at a time, with a button in the header for the whole wall.
From that far back its controls don't answer, so a double tap always comes closer.

# 16 Finer parts

**Goal.** Every control looks as good and as heavy as the round knob, above all the
pointer knob and the switches.

**Read.** `docs/design.md`, `docs/inspiration/notes.md` and the pictures it names,
`src/lib/ui/machine/`, `/showcase#controls`.

The user: "The knobs look great, the switches and selector knobs (and some other smaller
details) could use an improvement."

## What makes the knob work

Match this (`Dial.svelte`).

1. **Layers of different stuff:** black knurled bakelite (`.skirt`, ribs every 9°), then
   turned brass or steel at 62% of it (`.cap`), each with a 2px ink line.
2. **Hard value steps:** cream index on black, bright metal inside black, black notch on
   metal. It stands out on any enamel and either board.
3. **Light that stays put:** a conic gradient from the upper left, hairline rings and an
   inset highlight and shade. Ribs and marks turn under it.
4. **A shadow with height:** one long soft capsule to the lower right (1.26 × the size,
   0.5 fading to 0.13), joined to the body, not a second copy of its outline.
5. **Reads small:** at about 35px on a laptop it is still a ring, a disc and one mark.

## Worth changing, most important first

1. **Pointer knob** (`Selector.svelte`). A flat tan disc with a two-tone kite on it. At
   laptop size it looks like folded paper, and its shadow, a copy of the outline set far
   off, floats. The ivory points at ivory, with no dark to hold it.
   - **(proposed)** A chicken-head in thick ivory bakelite on a black or knurled-steel
     collar: rounded nose, waisted grip ridge, bevelled sides, one gloss streak, one dark
     index line to the tip, a brass screw at the pivot (`control-panel`, the big dials).
   - **(proposed)** The Dial's shadow, and a collar nicked at each setting, so it looks
     like it clunks. Printed settings stay where they are and as readable.
2. **In/Out switch** (`MainSwitch.svelte`). The paddle is a flat white wedge, like a
   lampshade; halfway it is a white lid. Down, it covers "Out".
   - **(proposed)** A thick tapered chrome shaft ending in a fat bakelite or ball grip,
     in a deep slot with a knurled collar; the shadow lengthens as it comes toward you
     (`knobs`, the middle lever; `vibe-woman`, the red-ball lever).
   - **(proposed)** A screwed-down plate with In and Out clear of the travel.
3. **Bat switch** (`BatSwitch.svelte`). The most used switch and the slightest: a hex nut
   and a short pin, about 30px on a laptop. Up and down are hard to tell apart.
   - **(proposed)** A longer, fatter lever with a ball tip that overhangs a round knurled
     nut on a washer, a bright spot on the ball, a long cast shadow (`switches`).
4. **Thumbwheel** (`Thumbwheel.svelte`). The wheel is a flat striped bar, like a vent.
   Slivers of the next numbers show at the window's edges like dirt.
   - **(proposed)** A barrel that bulges, with curved teeth catching the light, sunk in a
     slot with a lip. The window recessed, neighbours shown only while it turns.
5. **Knife switch** (`KnifeSwitch.svelte`). Thin orange sticks, yellow blocks for jaws, a
   grey pill for a handle that hides "In" when closed.
   - **(proposed)** Blades with a top and a side face, forked brass jaws that visibly
     grip them, a waisted black handle with brass ferrules; "In" moved clear.
6. **Red cover** (`GuardedSwitch.svelte`). Shut, a flat red card; open, a dark red
   trapezoid that doesn't look hinged to anything.
   - **(proposed)** A moulded U-shaped hood with side walls, a top face and a steel hinge
     barrel with its spring; open, you see into its hollow.
7. **Lit and push buttons** (`LampButton.svelte`, `PushButton.svelte`). Unlit amber is
   muddy brown, like a hole; the push button is painted rings with little height.
   - **(proposed)** A domed lens with a fresnel ring or facets, still glassy when dark,
     in a deeper bezel; a skirt that shows how far it goes in (`control-panel`, top row).

## Small details worth a pass

- **(proposed)** Cable ends: a short boot and metal collar instead of a flat disc.
- **(proposed)** Readout: a sunk window with the meter's glass streak. Empty, it reads as
  a text box (Hex Qwerty's chord).
- **(proposed)** Square control nut (`Jack.svelte`): as much shine and depth as the round.
- **(proposed)** Drawer cup pull (`Drawers.svelte`): two screws and a hollow, so it
  doesn't read as a half moon hung under the card.

## Leave alone

The round knob. Meters, lamps and scopes. Enamel, patterns, name badges and lettering.
Screws and the steel edge. Round and six-sided jacks. Cable bodies, weave and shadow.
Drawer fronts and the small machines inside. The treadle. Both boards.

## Limits

- Parts keep their props, behaviour, feel (`motion.ts`), footprint and press areas.
- SVG and CSS only, no image files. One fixed light from the upper left.
- Lamps and meters stay truthful. No rust, grime or photo texture.
- Light enough for a phone with a dozen machines: gradients and paths, no live filters or
  blurs that repaint as things move.
- Reduced motion, focus outlines and keyboard access stay.

## How to judge it

- Each part beside the round knob on `/showcase#controls`: same light, same weight.
- Before and after, in each position and halfway, on both boards.
- At real size on a laptop, then a phone: can you tell what it is and how it stands?
- Beside `switches`, `knobs` and `control-panel`.

**Done when.** The user can look at a machine and no control seems drawn by a different
hand from the knob.

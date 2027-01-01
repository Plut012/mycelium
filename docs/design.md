# Design

**Status (proposed):** built from the user's words and pictures, and shown in
`/showcase#freeze`. Not agreed until they've played with it.

## The vibe

An evening in a space-age lounge, around 1962. Outside, a violet dusk and a
ringed planet. In front of you, machines somebody cared about: bold enamel,
turned brass, warm little meters. You bought them, you know their quirks, and
they're switched on. It's glamorous and a bit funny, and the sound is serious.

## The two dials

- **Realness:** the machines are entirely sincere. One dry joke per machine at
  most, in the small lettering, never on a control's label.
- **Cartoon:** the scene is a flat painted poster. The machines lean less that
  way: flat paint and ink lines, but metal that catches light.

## Three rules

1. **Weight.** Parts move like objects. Knobs trail the hand slightly and catch
   on their marks. Switches snap. A lever falls back unless you pull it past the
   middle, then throws itself and knocks against its stop. The sound never
   waits for the animation.
2. **Truth.** Every dial, lamp and needle shows something real, measured from
   the sound or read from the engine. If it can't be true, leave it off.
3. **Metal is for touching.** What you can move is metal or bakelite with real
   light on it. What you can't is flat paint. You can tell what to grab at once.

## Look

- **Light:** one low sun from the upper left. It stays still when a knob turns.
  Shadows fall long to the lower right.
- **Line:** ink `#17142b` around everything, about 2px.
- **Paint:** each machine has its own enamel in three or four flat shapes cut at
  bold angles, and its own pattern. Freeze is a teal and pink slash; Halo is
  sun rays.
- **Layout:** sound comes in top left and leaves bottom right.
- **Type:** Jost for lettering, like engraved Futura. Yellowtail for the chrome
  name badge, nowhere else. Both are bundled, so they work offline.

| Role | Colours |
|---|---|
| Ink | `#17142b` |
| Dusk, top to horizon | `#20205f` `#2c3088` `#3f46ad` `#6462c6` `#a67fd0` `#ec9dc0` |
| Enamel | teal `#36a898`, pink `#f09bbd`, cream `#f7e0b0`, mustard `#e9a92b`, orange `#dd6b2b`, oxblood `#8c2f2b` |
| Metal | brass `#d9a94f`, steel `#b9bcc4` |
| Meters | lit `#ffd98a`, hot zone `#b3202a` |
| Lamps | red `#ff4a35`, amber `#ffae2e`, green `#35d68c` |

## Motion and sound

Movement comes from `src/lib/rack/motion.ts`, so weight is tuned in one place.
Meters warm up with the mains. On phones, detents and switches tap the
fingertip. Parts make no sound of their own: that space belongs to the music.
Reduced-motion settings are respected.

## Not this

- The old Ancient Forest look: brown panels, green glow, monospace.
- Neon, glass blur, soft grey cards.
- Photographic rust or grime. Wear belongs in the story, not in a texture.
- Decorative controls, or a meter that only pretends.
- People from the reference pictures. We take their world, not the figures.

## What this changes

Machines are bigger than today's panels. Freeze grows from 2 × 4 cells to
roughly 5 × 6, so a phone shows about one machine at a time.

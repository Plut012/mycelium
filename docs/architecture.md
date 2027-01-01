# Architecture

How Mycelium fits together today. For where it's going, see
[the vision](vision.md); planned interfaces live in the [task docs](tasks/00-plan.md).

## Stack

SvelteKit and TypeScript, built to static files. Web Audio for sound, IndexedDB
for saves, a compressed URL hash for sharing. No server.

## Map

```
src/routes/+page.svelte     Puts the components together, applies the theme
src/lib/rack/               What the rack does, with no DOM or styling
src/lib/store/              Rack state for the UI, active theme
src/lib/engine/Rack.ts      Module graph, connections, share links
src/lib/engine/Module.ts    ModuleEngine base class and manifest type
src/lib/engine/Port.ts      Port types
src/lib/engine/layout.ts    Where Tidy puts things
src/lib/modules/            One folder per module, listed in registry.ts
src/lib/starters/           The three patches an empty rack offers
src/lib/music/              Note data and theory shared by modules
src/lib/instruments/        Sample packs for the Sampler, streamed on demand
src/lib/ui/                 Everything visible: the wall, header and dialogs
src/lib/ui/machine/         The parts machines are built from
src/lib/themes/             The two boards, as CSS custom property maps
src/lib/showcase/           Exhibits for /showcase
```

## Modules

Each module has three files:

- **`manifest.ts`**: id, name, category, ports, parameters, size in grid cells.
- **`engine.ts`**: extends `ModuleEngine`. Builds its audio nodes in `create()`,
  registers them by port id, handles `applyParameter()`, cleans up in `destroy()`.
- **`Module.svelte`**: its front. Takes `MachineProps` and draws a `Plate`.

Native audio nodes come first. Rust Bucket, X-Factor and Halo use an
AudioWorklet because native nodes can't do what they need. From outside, both
kinds look the same.

Some modules build on others: Hex Qwerty extends the Hex Keys engine,
Bluesbreaker shares King of Tone's, and several use the note helpers in
`src/lib/music/`.

**To remove one:** delete the folder and its registry entry, and add its name to
`modules/archived.ts` so old saves can say what's missing. If sound passed through
it, name those ports there too: its neighbours are then joined as a save opens.

**To add one:** create the folder and three files, then add it to `registry.ts`.

## Ports

| Type | Carries | Wired as |
|---|---|---|
| `audio` | Sound | Node to node |
| `control` | Modulation | Node to `AudioParam` |
| `spore` | Note data | Callbacks from `emitSpore` to `onSpore` |

The rack does not check that two connected ports have the same type.

When a note cable is unplugged its note-offs can't arrive, so the rack calls
`releaseInput()` on the receiving engine. Modules that hold notes let go there.

## Rack

`Rack` holds the modules and connections and keeps the Web Audio graph matching
them. The store wraps it and exposes copies to Svelte. Positions are grid cells of
72px, not pixels, with overlap refused. The wall has no edges, so positions can be
negative. Each cable has one of four colours and keeps it. One that Tidy has dressed
over pegs also remembers which. Moving the machine at either end takes it off them.

## Machines

A machine is a `Plate` with parts on it, from `src/lib/ui/machine/`. The plate
fills its footprint and draws a jack for every port in the manifest. Give it a
`tread` and it's a stomp box instead, with that under its name. Parts only draw;
the engine holds the values. The wall passes each one:

- `powered`: whether the mains are on. Lamps and meters are dark without it.
- `wake()`: turns the mains on. Call it when someone plays.
- `moduleId`, `plugs`, `onPortConnect`: for the plate's jacks. Pass them straight on.

Needles, strings and screens share one clock, `machine/clock.ts`. It slows when
nothing moves and stops when nothing is listening; `followInView` also rests what is
off the screen. Don't start a frame loop of your own.

A `Needle` reads an analyser, or anything else through a `gauge`: its own scale and a
function that says where to point.

## Behaviour and looks

What the rack does lives in `src/lib/rack/` and is tested without a browser.
Components draw that state and report what the user did, so any of them can be
restyled or replaced without changing how the rack works.

| Behaviour | Decides | Drawn by |
|---|---|---|
| `patching.svelte.ts` | Waiting port, selected cable, where ports are | `CableLayer` |
| `cable.ts` | How a cable hangs, which is nearest a point, what it crosses | `PatchCable` |
| `shortcuts.ts` | What Delete, Backspace and Escape do | `CableLayer` |
| `turning.ts` | How far a drag or a key turns something, and which finger is turning it | `Dial`, `Treadle` |
| `scale.ts` | How a range is spread around a dial, what is printed, and where it catches | `Dial` |
| `motion.ts` | How heavy each kind of part feels | `ui/machine/` |
| `level.ts` | Where a needle points for a sound | `Needle` |
| `trace.ts` | Holding a wave still to look at | `Scope` |
| `view.svelte.ts` | Zoom, pan, pinch, double tap; the whole wall or one machine | `RackCanvas` |
| `moving.svelte.ts` | Lifting a module, and where it would land | `RackModule`, `RackCanvas` |
| `grid.ts` | Cell size, overlap, gaps | |
| `placing.ts` | Where a new module goes; Tidy | `ModuleBrowser`, `Header` |
| `saves.svelte.ts` | Naming, overwriting, opening, deleting; asking before unsaved changes are lost | `SavesDialog`, `StarterPicker` |
| `sharing.ts` | Making a link | `Header` |
| `notice.svelte.ts` | One message at a time, and how long it stays | `NoticeBar` |
| `storage.ts` | Reading and writing IndexedDB | |

**Browser events.** `ui/gestures.ts` turns wheel, touch and pointer events into
calls on `view` and `moving`. A new design applies its two actions,
`viewGestures` and `moduleDrag`, to its own elements. `CableLayer` does the same
for cables; how a cable looks is all in `PatchCable`.

**Marks that behaviour looks for.** These are the only things a component has to
keep. None of them is a class name.

| Attribute | Means |
|---|---|
| `data-module-id` | On a module: two taps here come closer to it |
| `data-drag-handle` | Pulling this moves the module. Controls inside it don't. A finger must hold it first; a slide pans |
| `data-port-jack`, with `data-module-id` and `data-port-id` | A cable can end here |
| `data-control` | Answers the pointer itself, so clicks never pick a cable. When a phone is too far back to use it, taps go to the machine instead |
| `data-play-view` | A full-screen play surface: the rack drops its zoom and lets it cover everything |
| `role="slider"`, `"switch"`, `"application"` | A finger here is using something, so others don't move the wall, and cables across it fade |

**Where ports are.** `CableLayer` finds jacks by `data-port-jack`,
`data-module-id` and `data-port-id`, and measures them again on the next frame
after anything in the rack changes. Panels never report positions themselves.

**Cables over controls.** Cables are drawn over panels but ignore the pointer. A
click picks the nearest cable unless it lands on a control: a button, field, an
interactive ARIA role, or anything marked `data-control` (`ui/controls.ts`). Give plain elements
that answer the pointer, such as playing surfaces, `data-control`.

## Saves

A save is overwritten only by the rack holding its id. New racks, starters and
opened share links get a fresh id, so they can't replace one. So does a save that
uses modules that no longer exist: the rest opens, a notice names what's missing,
and the original keeps everything. Racks from before version 4 had modules of other
sizes, so they are tidied as they open. `savedAt` is missing on older saves; they still
open and are listed last.

## Layout and starters

`arrange()` places modules by how far they are along the signal path. Notes, sound
and control from a source make the path; modulators that only send control hang
beneath their first target. Loops are cut where they run back towards a source.
A path wraps into whichever rows can be seen largest on a laptop, with a gap around
each module. It is pure, and runs only when the user presses Tidy or opens a starter
or an old rack. Whatever opens, the view shows all of it, or on a phone its
instrument.

Jacks are along the bottom edge, so a cable that goes back to the left, or up from a
modulator, would hang across dials. `arrange()` gives those cables pegs to lie over,
in the aisles between rows and beside stacks, where no machine is.

A starter lists modules, settings and cables, but no positions. To change what an
empty rack offers, edit `src/lib/starters/`.

## Parameters

The engine holds the one true value of every parameter. `setParameter()` records
it and calls the engine's `applyParameter()` to make it heard. Panels take their
starting values from `getParameter()`, and saves and share links are written
from `getParameters()`. So every control that should survive a save must be in
the manifest and go through `setParameter()`. An engine's own
starting values must match its manifest; a test checks this.

## Themes

A theme is a board: a map of CSS custom properties applied to the page's outer
element. Components read them through the cascade. There are two, navy and cream;
navy is the default. The user's choice is remembered on the device, and a save
brings its own. To add one, create a folder with `theme.ts` and list it in
`themes/index.ts`. Machines look the same on every board.

## Seeing the signal

An engine can return an `AnalyserNode` from `getAnalyserNode()` for its front to
draw, or `null` if it has nothing to show. One that shows more than its output,
such as Duet's strings or X-Factor's drift, adds a tap for each.

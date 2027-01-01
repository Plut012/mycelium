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
src/lib/engine/Rack.ts      Module graph and connections
src/lib/engine/link.ts      A rack as a compressed link, and back
src/lib/engine/Module.ts    ModuleEngine base class and manifest type
src/lib/engine/Port.ts      Port types
src/lib/engine/layout.ts    Where Tidy puts things
src/lib/modules/            One folder per module, listed in registry.ts
src/lib/starters/           The three patches an empty rack offers
src/lib/music/              Note data and theory shared by modules
src/lib/instruments/        Sample packs for the Sampler, streamed on demand
src/lib/ui/                 Everything visible: the wall, drawers, header and menu
src/lib/ui/machine/         The parts machines are built from
src/lib/themes/             The two boards, as CSS custom property maps
src/lib/showcase/           Exhibits for /showcase
```

## Modules

Each module has three files:

- **`manifest.ts`**: id, name, category, drawer, ports, parameters, size in grid cells.
  The category is what Tidy goes by; the drawer is where people find it.
- **`engine.ts`**: extends `ModuleEngine`. Builds its audio nodes in `create()`,
  registers them by port id, handles `applyParameter()`, cleans up in `destroy()`.
- **`Module.svelte`**: its front. Takes `MachineProps` and draws a `Plate`.

Native audio nodes come first. Fuzz, Tape Wear and Shimmer use an
AudioWorklet because native nodes can't do what they need. From outside, both
kinds look the same.

Some modules build on others: Hex Qwerty extends the Hex Keys engine, and several
use the note helpers in `src/lib/music/`.

**To remove one:** delete the folder and its registry entry, and add its name to
`modules/archived.ts` so old saves can say what's missing. If sound passed through
it, name those ports there too: its neighbours are then joined as a save opens.

**To rename one, or join two:** change them, and say in `modules/renamed.ts` what the old
one becomes: its new type, what its settings were when a save leaves them out, the same
sound in today's settings, and any jack whose id changed. `openRack()` passes every wall
and link through `asToday()` there, which is the only place that knows old names. Render
the old and the new before you trust it. The code from before the last merge is at the
tag `archive/pre-merge`.

**To add one:** create the folder and three files, then add it to `registry.ts`.

## Ports

| Type | Carries | Wired as |
|---|---|---|
| `audio` | Sound | Node to node |
| `control` | Modulation | Node to `AudioParam` |
| `spore` | Note data | Callbacks from `emitSpore` to `onSpore` |

`canConnect()` in `rack/joining.ts` says what may be plugged into what: an output into
an input of the same type, on another machine. Hands go through it. The `Rack` itself
doesn't check, so older saves that mixed types still open and sound as they did.

When a note cable is unplugged its note-offs can't arrive, so the rack calls
`releaseInput()` on the receiving engine. Modules that hold notes let go there.

## Rack

`Rack` holds the modules and connections and keeps the Web Audio graph matching
them. The store wraps it, exposes copies to Svelte, and tells whoever asked with
`onRackChange()` of every change. Undo and saving both hang on that, so a new way to
change the rack gets them for free. `together()` makes several changes count as one. Positions are grid cells of
72px, not pixels, with overlap refused. The wall has no edges, so positions can be
negative. Each cable has one of four colours and keeps it. One that Tidy has dressed
over pegs also remembers which. Moving the machine at either end takes it off them.

## Machines

A machine is a `Plate` with parts on it, from `src/lib/ui/machine/`. The plate
fills its footprint and draws a jack for every port in the manifest. Parts only draw;
the engine holds the values. The wall passes each one:

- `powered`: whether the mains are on. Lamps and meters are dark without it.
- `wake()`: turns the mains on. Call it when someone plays.
- `moduleId`, `plugs`, `answer`: for the plate's jacks. Pass them straight on.

In the drawers and the tray, `StillMachine` draws the same component small, on an engine
whose `create()` is never called and with `powered` false. So a front has to draw without
audio nodes, and must not start anything by itself.

Needles, strings and screens share one clock, `machine/clock.ts`. It slows when
nothing moves and stops when nothing is listening; `followInView` also rests what is
off the screen. Don't start a frame loop of your own.

`Dial` is for amounts. Whatever chooses is a `Selector`, or a `Thumbwheel` for a count;
both take a list of `options`, so one can stand in for the other. `BatSwitch`,
`KnifeSwitch` and `GuardedSwitch` take the same three things too. The mouse wheel turns a
selector only when the scroll began on it (`scrolling.ts`), so zooming the wall can't.

A `Needle` reads an analyser, or anything else through a `gauge`: its own scale and a
function that says where to point.

## Behaviour and looks

What the rack does lives in `src/lib/rack/` and is tested without a browser.
Components draw that state and report what the user did, so any of them can be
restyled or replaced without changing how the rack works.

| Behaviour | Decides | Drawn by |
|---|---|---|
| `pressing.ts` | Whether a press is a tap, a slide or taking hold; sliding the wall along at its edge | `gestures.ts` |
| `patching.svelte.ts` | The cable in the hand, which jack catches it, the tray of what fits, where jacks are | `CableLayer`, `Hand`, `FitTray` |
| `joining.ts` | `canConnect`, `fits`, `insertInto`: what goes with what | |
| `cable.ts` | How a cable hangs, swings and falls, which is nearest a point, what it crosses | `PatchCable` |
| `drawers.svelte.ts` | What is in each drawer, and which one is open | `Drawers` |
| `history.svelte.ts` | Undo and redo, and offering to undo what was just removed | `WallMenu`, `NoticeBar` |
| `hands.svelte.ts` | Which controls have a hand on them | `CableLayer` |
| `shortcuts.ts` | What keys do to the whole wall | `gestures.ts` |
| `turning.ts` | How far a drag or a key turns something, and which finger is turning it | `Dial`, `Treadle`, `Settling` |
| `selecting.ts` | When a knob gives and drops into its next setting, where settings are printed, which one a press or a scroll means | `Selector`, `Thumbwheel`, through `Settling` |
| `throwing.ts` | A switch following the hand, and going over past its middle | `MainSwitch`, `KnifeSwitch`, through `Thrown` |
| `scale.ts` | How a range is spread around a dial, what is printed, and where it catches | `Dial` |
| `motion.ts` | How heavy each kind of part feels | `ui/machine/` |
| `level.ts` | Where a needle points for a sound | `Needle` |
| `trace.ts` | Holding a wave still to look at | `Scope` |
| `view.svelte.ts` | Zoom, pan, pinch, double tap; the whole wall and back | `Canvas`, `RackCanvas` |
| `moving.svelte.ts` | A machine in the hand: where it would land, which cable it would go in, whether it's put away | `RackModule`, `RackCanvas`, `Hand` |
| `grid.ts` | Cell size, overlap, the nearest place with room | |
| `walls.svelte.ts` | When a wall is stored, which one opens, two tabs, nowhere to store it | `WallMenu`, `WallName` |
| `sharing.ts` | Making a link | `WallMenu` |
| `notice.svelte.ts` | One message at a time, and how long it stays | `NoticeBar` |
| `storage.ts` | IndexedDB, drafts in localStorage, and which wall was last open | |

**Browser events.** `ui/gestures.ts` decides what a press landed on (a jack, a cable,
a machine's paint, the bare wall) and hands it to `pressing`. That is the only place
where gestures compete, so look there first when two of them do. A new design applies
its three actions, `wallGestures`, `drawerGestures` and `rightClicks`, to its own
elements.

**In the hand.** `Hand` draws whatever is carried above everything else, drawers
included. A machine from the wall keeps its own front until it's over the drawers. A
plug that is pulled out falls silent at once, but the cable stays in the patch until
it's let go somewhere, so Escape and undo see one change or none.

**Marks that behaviour looks for.** These are the only things a component has to
keep. None of them is a class name.

| Attribute | Means |
|---|---|
| `data-module-id` | On a module: two taps here come closer to it |
| `data-drag-handle` | Pulling this moves the module. Controls inside it don't. A finger must hold it first; a slide pans |
| `data-port-jack`, with `data-module-id` and `data-port-id` | A cable can end here |
| `data-cable-id` | On a cable: Delete unplugs it while it has the focus |
| `data-machine`, with `data-scale` | In a drawer: a machine of this type, drawn at this scale |
| `data-control` | Answers the pointer itself, so clicks never pick a cable. When a phone is too far back to use it, taps go to the machine instead |
| `data-play-view` | A full-screen play surface: the rack drops its zoom and lets it cover everything |
| `role="slider"`, `"switch"`, `"application"` | A finger here is using something, so others don't move the wall, and cables across it fade |

**Where ports are.** `CableLayer` finds jacks by `data-port-jack`,
`data-module-id` and `data-port-id`, and measures them again on the next frame
after anything in the rack changes. Panels never report positions themselves.

**Cables over controls.** Cables are drawn over panels but ignore the pointer. A
press takes the nearest cable unless it lands on a control: a button, field, an
interactive ARIA role, or anything marked `data-control` (`ui/controls.ts`). Give plain elements
that answer the pointer, such as playing surfaces, `data-control`.

## Undo

`history` keeps the patch as it was before every step. To go back, `Rack.become()`
compares two patches by id and changes only what differs, so an engine that is in both
is never touched and its sound doesn't break. Turning a control is one step, from when
a hand lands on it until it lifts; from the keyboard, until it rests. Opening another
wall starts a new history. The wall's name and board aren't part of it.

## Walls

Every wall stores itself in IndexedDB shortly after each change, under its own id. A
draft goes to localStorage first, at once, so closing the tab can't lose the last
change; the next page to open stores any draft left behind. Which wall was open is
remembered per tab, and for the browser.

- **Two tabs on one wall.** Storing checks, in the same transaction, that nobody has
  stored a newer one since. If someone has, this tab carries on as a copy with its own
  name.
- **No room, or no database.** The draft carries the wall. If that fails too, a notice
  says so and the page asks before it closes.
- **Links** become a wall of their own, and the link leaves the address bar, so
  reloading opens the wall with your changes.
- **Starters** nobody has changed, and empty walls, are dropped when you leave them.
- **Older saves** are walls too, and are only written once something changes. Racks from
  before version 4 are tidied as they open, as modules had other sizes. One that uses
  modules that no longer exist opens without them, names them in a notice, and puts
  changes in a copy. One that uses renamed modules opens with today's. If a machine has
  grown since it was saved and would touch a neighbour, it steps aside.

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
it and calls the engine's `applyParameter()` to make it heard. Fronts read
`getParameter()` in `$derived()`, so they follow undo as well as hands. Walls, links
and undo all read `getParameters()`. So every control that should survive must be in
the manifest and go through `setParameter()`. Echo's runaway isn't there on purpose: it's
something you do, and a wall should never open howling. An engine's own starting values must
match its manifest; a test checks this.

## Themes

A theme is a board: a map of CSS custom properties applied to the page's outer
element. Components read them through the cascade. There are two, navy and cream;
navy is the default. The user's choice is remembered on the device, and a save
brings its own. To add one, create a folder with `theme.ts` and list it in
`themes/index.ts`. Machines look the same on every board.

## Seeing the signal

An engine can return an `AnalyserNode` from `getAnalyserNode()` for its front to
draw, or `null` if it has nothing to show. One that shows more than its output,
such as Duet's strings or Tape Wear's drift, adds a tap for each.

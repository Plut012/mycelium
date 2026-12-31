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
src/lib/ui/                 Everything visible; index.ts lists what panels use
src/lib/themes/             Themes as CSS custom property maps
```

## Modules

Each module has three files:

- **`manifest.ts`**: id, name, category, ports, parameters, size in grid cells.
- **`engine.ts`**: extends `ModuleEngine`. Builds its audio nodes in `create()`,
  registers them by port id, handles `applyParameter()`, cleans up in `destroy()`.
- **`Module.svelte`**: the panel. Receives `engine`, `moduleId`,
  `connectedPorts` and `onPortConnect`.

Native audio nodes come first. Rust Bucket, X-Factor, Freeze and Halo use an
AudioWorklet because native nodes can't do what they need. From outside, both
kinds look the same.

Some modules build on others: Hex Qwerty extends the Hex Keys engine,
Bluesbreaker shares King of Tone's, and several use the note helpers in
`src/lib/music/`.

**To remove one:** delete the folder and its registry entry, and add its name to
`modules/archived.ts` so old saves can say what's missing.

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
72px, not pixels, with overlap refused. The grid is 24 × 16 cells and grows to
hold what's on it.

## Behaviour and looks

What the rack does lives in `src/lib/rack/` and is tested without a browser.
Components draw that state and report what the user did, so any of them can be
restyled or replaced without changing how the rack works.

| Behaviour | Decides | Drawn by |
|---|---|---|
| `patching.svelte.ts` | Waiting port, selected cable, where ports are | `CableLayer` |
| `cable.ts` | How a cable hangs, which one is nearest a point | `PatchCable` |
| `shortcuts.ts` | What Delete, Backspace and Escape do | `CableLayer` |
| `turning.ts` | How far a drag turns a knob, and which finger is turning it | `Knob` |
| `view.svelte.ts` | Zoom, pan, pinch, double tap, showing the whole patch | `RackCanvas` |
| `moving.svelte.ts` | Dragging a module from cell to cell | `RackModule`, `RackCanvas` |
| `grid.ts` | Cell size, overlap, gaps, how big the grid is | |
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
| `data-module-id` | On a module: touches here don't pan the rack |
| `data-drag-handle` | Dragging this moves the module |
| `data-port-jack`, with `data-module-id` and `data-port-id` | A cable can end here |
| `data-control` | Answers the pointer itself, so clicks never pick a cable |
| `data-play-view` | A full-screen play surface: the rack drops its zoom and lets it cover everything |
| `role="slider"` | A finger here turns something, so others don't move the rack |

**Where ports are.** `CableLayer` finds jacks by `data-port-jack`,
`data-module-id` and `data-port-id`, and measures them again on the next frame
after anything in the rack changes. Panels never report positions themselves.

**Cables over controls.** Cables are drawn over panels but ignore the pointer. A
click picks the nearest cable unless it lands on a control: a button, field, an
interactive ARIA role, or anything marked `data-control`. Give plain elements
that answer the pointer, such as playing surfaces, `data-control`.

## Saves

A save is overwritten only by the rack holding its id. New racks, starters and
opened share links get a fresh id, so they can't replace one. So does a save that
uses modules that no longer exist: the rest opens, a notice names what's missing,
and the original keeps everything. `savedAt` is missing on older saves; they still
open and are listed last.

## Layout and starters

`arrange()` places modules by how far they are along the signal path. Notes, sound
and control from a source make the path; modulators that only send control hang
beneath their first target. Loops are cut where they run back towards a source.
Rows wrap at 18 cells, as evenly as they can. It is pure, and runs only when the
user presses Tidy or opens a starter. Either way, as when opening a save, the view
then shows the whole patch.

A starter lists modules, settings and cables, but no positions. To change what an
empty rack offers, edit `src/lib/starters/`.

## Parameters

The engine holds the one true value of every parameter. `setParameter()` records
it and calls the engine's `applyParameter()` to make it heard. Panels take their
starting values from `getParameter()`, and saves and share links are written
from `getParameters()`. So every control that should survive a save must be in
the manifest and go through `setParameter()`. Mark gestures that shouldn't be
saved, such as holding a freeze, `momentary`. An engine's own starting values
must match its manifest; a test checks this.

## Themes

A theme is a map of CSS custom properties applied to the rack container.
Components read them through the cascade. See `src/lib/themes/types.ts`. To add
one, create a folder with `theme.ts` and list it in `themes/index.ts`.

## Seeing the signal

An engine can return an `AnalyserNode` from `getAnalyserNode()` for its panel to
draw, or `null` if it has nothing to show.

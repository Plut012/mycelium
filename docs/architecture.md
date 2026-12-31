# Architecture

How Mycelium fits together today. For where it's going, see
[the vision](vision.md); planned interfaces live in the [task docs](tasks/00-plan.md).

## Stack

SvelteKit and TypeScript, built to static files. Web Audio for sound, IndexedDB
for saves, a compressed URL hash for sharing. No server.

## Map

```
src/routes/+page.svelte     The rack: grid, patching, presets, dialogs
src/lib/store/              Rack state for the UI, active theme
src/lib/engine/Rack.ts      Module graph, connections, save and share
src/lib/engine/Module.ts    ModuleEngine base class and manifest type
src/lib/engine/Port.ts      Port types and note-data payloads
src/lib/modules/            One folder per module, listed in registry.ts
src/lib/instruments/        Sample packs for the Sampler, streamed on demand
src/lib/ui/                 Knob, Toggle, Footswitch, PortJack, PatchCable, ...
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

Some modules build on others: Hex Qwerty and Fretboard extend the Hex Keyboard
engine, Bluesbreaker shares King of Tone's, and several use the note helpers in
`keyboard/music.ts`.

**To add one:** create the folder and three files, then add it to `registry.ts`.

## Ports

| Type | Carries | Wired as |
|---|---|---|
| `audio` | Sound | Node to node |
| `control` | Modulation | Node to `AudioParam` |
| `spore` | Note data | Callbacks from `emitSpore` to `onSpore` |

The rack does not check that two connected ports have the same type.

## Rack

`Rack` holds the modules and connections and keeps the Web Audio graph matching
them. The store wraps it and exposes copies to Svelte. Positions are grid cells,
not pixels: 24 × 16 cells of 72px, with overlap refused.

**Known gap:** nothing in the UI disconnects a cable (task 02).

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

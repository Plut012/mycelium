# Mycelium — Development Rules

## What This Is
A travelling music studio in a browser: build a signal path, give it a face, play it on a laptop or phone. Read `docs/vision.md` before proposing work; the current plan is `docs/tasks/00-plan.md`.

## Stack
- **Frontend:** SvelteKit + TypeScript
- **Audio:** Web Audio API (native browser)
- **Persistence:** IndexedDB (client-side)
- **Container:** Docker + nginx (static build)

## Core Rules

- **Simple, robust, clever — in that order.** Always.
- **No backend.** This is a pure frontend application.
- **Web Audio API is the signal path.** Use native AudioNodes first. Where they can't do the job, use an AudioWorklet inside a module. Both look identical from the outside.
- **Modules are self-contained.** Each module lives in `src/lib/modules/{name}/` with three files: `manifest.ts`, `engine.ts`, `Module.svelte`. No exceptions.
- **Behaviour apart from looks.** Rules and state live in plain modules under `src/lib/rack/` with no DOM or styling, and have tests. Svelte components only draw that state and pass on what the user did. `src/lib/ui/gestures.ts` connects browser events to it, and is the one place that decides what a press landed on.
- **Hands, not menus.** Look for the gesture before adding a button or a dialog. Show what letting go will do. Undo instead of asking. Every gesture also works by touch, and everything works by keyboard alone.
- **Every change goes through the store.** Undo and autosave listen there. Use `together()` for changes that are one step to the user.
- **Keys.** Letters, digits and signs play notes, so they are never shortcuts on their own.
- **Machines are real.** Build fronts from the parts in `src/lib/ui/machine/`, and follow `docs/design.md`: weight, truth, metal is for touching. Every dial, lamp and needle shows something true.
- **Lab machines, not pedals.** One job each, and a plain name that says it. No real product names outside code comments. Renaming or joining modules goes through `src/lib/modules/renamed.ts`, so old walls keep their sound.
- **Themes are CSS custom property maps.** A theme is a board, navy or cream. It sets custom properties on the rack container; components inherit them through the CSS cascade. No prop drilling, no theme context. See `src/lib/themes/types.ts` for the contract.
- **Grid-based layout.** Modules snap to a 72px grid. Positions are grid coordinates (col, row), not pixels. Modules declare `gridWidth`/`gridHeight` in their manifest. No overlapping — collision detection enforced. The wall has no edges.
- **No core changes for extensions.** Adding a module or theme must never require modifying engine code or other modules, beyond its line in the registry.
- **Patch cables hang in front.** A parabola that closely matches a catenary; longer cables droop more, up to a limit. Tidy dresses those that would cross dials over pegs.
- **URL-encoded sharing.** Rack state compresses into a URL hash. No backend needed to share a patch.

## Module Creation Checklist
1. `manifest.ts` — id, name, category, `drawer`, ports, parameters, `gridWidth`, `gridHeight`
2. `engine.ts` — extends `ModuleEngine`, creates AudioNodes in `create()`, handles values in `applyParameter()`, cleans up in `destroy()`
3. `Module.svelte` — takes `MachineProps`, reads `engine.getParameter()` in `$derived()`, calls `engine.setParameter()`, and draws a `Plate` with its own enamel. The plate adds the jacks. Choose each control by what it sets, from the table in `docs/design.md`
   It must also draw on an engine that was never started, as that's what lies in the drawers
4. Add to `src/lib/modules/registry.ts`, where it should lie in its drawer
5. Run `npm test` and `npm run check`
6. Try it: it lies in its drawer, snaps to the pegs, connects, produces or processes signal

## What NOT to Build
- No DAW features, music player or plugin formats (VST, AU, etc.)
- No user accounts, authentication or backend API
- No MIDI support (yet)
- No schematic editor until the circuit experiment (task 10) proves useful

## Code Style
- TypeScript strict mode
- Svelte components: one component per file, props over context where possible
- Stores: minimal, derived where possible
- CSS: scoped per component, theme values consumed via CSS custom properties (not props)
- Grid: import `CELL` from `src/lib/rack/grid.ts`; never write 72

## Directory Reference
```
src/lib/engine/     — Core audio engine classes
src/lib/rack/       — Rack behaviour with no visuals: patching, moving, undo, view, walls
src/lib/modules/    — Module library (each module = own directory)
src/lib/starters/   — The three patches an empty rack offers
src/lib/music/      — Note data and theory shared by modules
src/lib/ui/         — Everything visible: the wall, drawers, header and menu
src/lib/ui/machine/ — The parts machines are built from
src/lib/themes/     — The two boards
src/lib/showcase/   — Exhibits for `/showcase`
src/lib/store/      — Svelte stores (the rack, and who is told of its changes; theme)
docs/vision.md      — Vision, with one doc per critical part in docs/vision/
docs/tasks/         — The plan (00-plan.md) and one doc per task
docs/architecture.md — How the code fits together
docs/reference/     — Layout theory, pedalboard signal path, Duet notes
docs/archive/       — Finished build plans (removed code: tags archive/pre-refocus, archive/pre-instruments, archive/freeze, archive/pre-merge)
```

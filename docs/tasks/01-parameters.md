# 01 Parameters: one source of truth

**Goal.** What you hear, what the knobs show, and what is saved or shared are
always the same values.

**Read.** `docs/vision/patching.md`, `src/lib/engine/Module.ts`,
`src/lib/engine/Rack.ts`, `src/lib/store/rack.svelte.ts`.

**The problem today**
- `Rack.serialize()` writes every manifest default instead of current values,
  so Save and Share lose all settings.
- Each `Module.svelte` hardcodes its starting knob values, so after a preset or
  load the knobs disagree with the sound.

**Scope**
1. `ModuleEngine` records parameters (interface below). Rename each engine's
   `setParameter` to `applyParameter`. `hex-qwerty` and `fretboard` call
   `super.setParameter`; make those `super.applyParameter`.
2. `Rack.addModule` calls `engine.initParameters(manifest.parameters)` before
   `engine.create()`. It records defaults without applying them, so check that
   each engine's internal starting values match its manifest.
3. Every `Module.svelte` starts its state from `engine.getParameter(...)`.
   Presets and loads set parameters in the same tick as `addModule`, before the
   component mounts, so no subscription is needed.
4. Add parameters the UI sets but the manifest omits: `arp87.program`,
   `hammertone.type`, `king-of-tone.mode`, `king-of-tone.gainLevel`.
   `bluesbreaker` reuses King's UI, so it needs matching entries or a fallback.
5. The sampler's loaded instrument is not a parameter, so it is lost too. Add a
   sampler parameter `instrument` (`''` = built-in tone). Applying a non-empty
   id loads that pack from `instrumentPacks`; the UI shows progress as now.
   Choosing a built-in tone clears it.
6. `serialize()` uses `engine.getParameters()`.
7. Merge the duplicated bodies of `loadRack` and `loadFromURL` in the store.
8. Add `run.sh`, replacing `run` and `start`: one command, prints a LAN address.
9. Add a `check` script (`svelte-check`) and fix the 4 existing type errors.
10. Add a test runner and round-trip tests for `getParameters`/`serialize`.

**Out.** Undo history, naming saves (02), changing how anything sounds.

**Creates**
```ts
type ParamValue = number | string;

// ModuleEngine
initParameters(defs: ParameterDefinition[]): void;   // record defaults only
setParameter(name: string, value: ParamValue): void; // record, then apply
getParameter<T extends ParamValue>(name: string): T;
getParameters(): Record<string, ParamValue>;         // a copy
protected abstract applyParameter(name: string, value: ParamValue): void;

// RackState gains
version: 2;   // absent = v1; still loads
```
Toggles are stored as `0 | 1`.

**Done when.** For every module: change each control, save, reload, and both
sound and controls match. The same holds through a share link. Older saves open.
`npm run check` reports 0 errors.

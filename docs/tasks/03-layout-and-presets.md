# 03 Layout and presets

**Goal.** Any patch can be tidied so signal reads left to right, and presets
are data rather than page code.

**Read.** `docs/vision/patching.md`, the preset and grid sections of
`src/routes/+page.svelte` (24 × 16 cells, 72px each).

**Scope**
1. Move presets to `src/lib/presets/`, one file each plus an index. Move
   `loadPreset` into the store.
2. Presets may omit positions; `arrange` supplies them.
3. Add a "Tidy" button that runs `arrange` on the current rack. It runs only
   when asked, never by itself.
4. `arrange` places sources left and outputs right, by distance along the
   signal path. Modulators sit beneath what they modulate. Loops must not hang
   it. Long chains wrap to a new row. The grid may grow to fit; nothing overlaps.
5. One shared `CELL` constant. It is currently defined twice.
6. Trim the preset list **(proposed; confirm the list with the user first)**.
   Keep The Tin, Chamber, Hex Qwerty, Hex Haze, Hex Chords, Pedalboard,
   Pedalboard: Lead and Euclid Groove. Drop Simple Tone, Warm Lead, Full Patch,
   Sampler Keys and Fretboard.
7. Replace the piano and guitar mappings where they feed a kept preset
   **(proposed)**: both Pedalboards use Fretboard and Euclid Groove uses
   Keyboard; use Hex Qwerty instead. Then archive the two modules. Hex Qwerty
   and others import `keyboard/music.ts` and the `NoteSpore` type from
   `keyboard/engine.ts`, so move those to `src/lib/music/` first.

**Out.** Animated transitions, cable routing around modules, user folders.

**Creates**
```ts
// src/lib/presets/types.ts
interface Preset {
  id: string; name: string; description: string;
  modules: { type: string; key?: string; position?: { x: number; y: number };
             params?: Record<string, number | string> }[];
  connections: { from: { key: string; port: string };
                 to:   { key: string; port: string } }[];
}
// key defaults to type. Sampler packs use params.instrument (from 01).

// src/lib/engine/layout.ts (pure, unit-tested)
arrange(
  modules: { id: string; size: { w: number; h: number }; category: ModuleCategory }[],
  connections: { from: string; to: string; kind: 'audio' | 'control' | 'spore' }[],
): Map<string, { x: number; y: number }>;

// store
loadPreset(preset: Preset): void;
```

**Uses (from 01)**
```ts
engine.setParameter(name: string, value: number | string): void;
```

**Done when.** Tidy turns a deliberately scrambled Pedalboard into a readable
left-to-right chain, and presets are gone from `+page.svelte`.

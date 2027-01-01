# 03 Layout and starters

**Goal.** Any patch can be tidied so signal reads left to right, and the app
starts from three instruments instead of a list of presets.

**Read.** `docs/vision.md`, `docs/vision/patching.md`, the preset and grid
sections of `src/routes/+page.svelte` (24 × 16 cells, 72px each), and
`src/lib/rack/`, which task 02 began.

**Scope**
1. **Archive what the vision has left behind** (agreed). Tag the commit you
   start from `archive/pre-instruments`, then delete:
   - every preset and the preset menus. Don't repair or port them.
   - the modules `keyboard`, `fretboard`, `tin-keys` and `compass`. Compass only
     accepts notes from Tin Keys.
   - anything left unused once those are gone.

   Other modules import `keyboard/music.ts` and the `NoteSpore` type from
   `keyboard/engine.ts`, so move those to `src/lib/music/` first. Everything
   else stays, including the Sampler's sounds and the other Tin modules.
2. A save or share link that uses an archived module still opens, and says in
   the app which modules are missing.
3. Add three starters in `src/lib/starters/`: Duet, Hex Keys and Hex Qwerty,
   each a short patch that sounds good straight away. Duet takes Chamber's
   sound: Duet → X-Factor → Halo → Output (Freeze sat before Halo until task 12
   archived it). The hex pair can use Tin
   Voice or the Sampler. An empty rack offers the three, with the ones for the
   device in hand first. The user judges the sound.
4. Add a "Tidy" button that runs `arrange` on the current rack. It runs only
   when asked, never by itself.
5. `arrange` places sources left and outputs right, by distance along the
   signal path. Modulators sit beneath what they modulate. Loops must not hang
   it. Long chains wrap to a new row. The grid may grow to fit; nothing overlaps.
6. One shared `CELL` constant. It is currently defined twice.
7. Finish separating behaviour from looks, as 02 began: grid placement, dragging
   and zoom move to `src/lib/rack/` with tests; the module browser, header and
   rack canvas become components. `+page.svelte` only puts them together. After
   this, a visual overhaul touches components and themes and nothing else.
8. On a phone the module list starts closed; today it covers most of the rack.
9. Loading a save or a starter asks first when the current rack has unsaved
   changes, as New already does.

**Out.** Animated transitions, cable routing around modules, user folders.

**Creates**
```ts
// src/lib/starters/types.ts
interface Starter {
  id: string; name: string; description: string;
  modules: { type: string; key?: string;
             params?: Record<string, number | string> }[];
  connections: { from: { key: string; port: string };
                 to:   { key: string; port: string } }[];
}
// key defaults to type. Positions come from arrange.

// src/lib/engine/layout.ts (pure, unit-tested)
arrange(
  modules: { id: string; size: { w: number; h: number }; category: ModuleCategory }[],
  connections: { from: string; to: string; kind: 'audio' | 'control' | 'spore' }[],
): Map<string, { x: number; y: number }>;

// store
loadStarter(starter: Starter): void;
```

**Uses (from 01)**
```ts
engine.setParameter(name: string, value: number | string): void;
```

**Done when.** Each starter plays within one tap or click of opening the app,
and Tidy turns a deliberately scrambled pedal chain into a readable line.

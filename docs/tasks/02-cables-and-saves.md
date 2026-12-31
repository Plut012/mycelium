# 02 Cables and saves

**Goal.** Every cable can be unplugged, and saves behave like files you own.
The behaviour lives outside the page, ready for the visual overhaul.

**Read.** `docs/vision/patching.md`, `src/lib/ui/PatchCable.svelte`,
`src/lib/store/rack.svelte.ts`, the cable and dialog parts of
`src/routes/+page.svelte`.

**The problem today**
- `disconnectPorts` exists in the store but nothing calls it, and the cable SVG
  ignores pointer events. Removing a module is the only way to unplug.
- After loading a rack no cables are drawn until something forces a redraw,
  such as toggling Cables off and on. `portPositions` in `+page.svelte` is a
  plain `Map`, so filling it doesn't update the cables.
- `setRackName` is never called, so every save is "Untitled Rack".
- There is no way to start a new rack, so saving always overwrites the previous
  save made in the same session.
- `Rack.deleteSaved` has no UI.

**Scope**
1. Cables appear as soon as a save or share link loads, and follow
   modules as they move.
2. Click or tap a cable to select it; a × appears at its midpoint. The × or
   Delete/Backspace unplugs it. Give cables an invisible hit area about 20px
   wide. Module controls stay on top of cables.
3. Save asks for a name, with "Save" (overwrite) and "Save as new".
4. The load list shows name and date, newest first, with delete and confirm.
5. A "New" action starts an empty rack with a new id. Presets are about to be
   archived (03), so leave their code alone.
6. The rack's name shows in the header.
7. Use an in-app message for Share instead of `alert`, and say so if copying to
   the clipboard failed.

8. Put patching and save behaviour in `src/lib/rack/`, with no DOM or styling,
   and unit-test it. `+page.svelte` only draws the state and passes on events.
   Move the cable layer and the save and load dialog into components of their
   own. Keep the look plain; it will be replaced.

**Out.** Moving the grid, zoom and module browser out of the page (03), visual
polish, undo, folders, cloud sync, export to file.

**Creates**
```ts
// src/lib/rack/patching.svelte.ts: which port is waiting, which cable is chosen
interface Point { x: number; y: number }           // rack coordinates
interface Patching {
  readonly pending: PortRef | null;
  readonly selected: string | null;                // connection id
  pressPort(port: PortRef): void;                  // start, finish or switch
  cancel(): void;
  select(connectionId: string | null): void;
  removeSelected(): void;
  setPortPosition(port: PortRef, at: Point): void; // reported by whatever draws it
  ends(connection: Connection): { from: Point; to: Point } | null;
}
export const patching: Patching;

// store
newRack(name?: string): void;                     // clears, new id
saveRack(name: string, asNew?: boolean): Promise<void>;
deleteSave(id: string): Promise<void>;
listSaves(): Promise<{ id: string; name: string; savedAt: number }[]>;
// RackState gains
savedAt?: number;                                 // absent on older saves
// PatchCable gains props
selected?: boolean; onSelect?: () => void; onRemove?: () => void;
```

**Uses (from 01)**
```ts
engine.getParameters(): Record<string, number | string>;
```

**Done when.** Every cable in a ten-module rack can be unplugged by mouse and by touch,
and three named saves can be opened, overwritten and deleted independently.

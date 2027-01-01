# 14 Hands on

**Goal.** Building and changing a patch is done with your hands, not with menus:
simple, robust, and a pleasure. It replaces the old task 04.

**Read.** `docs/vision/patching.md`, `docs/design.md`, `docs/architecture.md`, and
all of `src/lib/rack/` and `src/lib/ui/` outside `machine/`.

**Cables**
1. **Plug in:** drag from a jack to another. While you hold a cable, jacks that
   can take it light up and the rest go quiet. Mismatched types are refused; the
   rack doesn't check this today. Nearby jacks catch the plug.
2. **Unplug:** one right click on a cable. Or pull its plug out and let go over
   empty wall. Or drag the cable down to the drawers.
3. **Move:** pull a plug out and push it into another jack.
4. Pressing an occupied *in* jack pulls out its newest cable. An *out* jack
   always starts a new one; to move that end, take hold of the cable near it.
5. **A new cable dropped on empty wall** opens a small tray of the machines that
   fit. Choosing one hangs it there, already plugged in. A plug you *pulled out*
   never opens the tray.
6. Clicking one jack and then another still works, for keyboards and steady hands.
   The selected-cable × goes.

**Machines**

7. **Drawers** replace the module list: a row along the bottom named for what you
   want to do: Play, Voices, Shape, Dirt, Space, Movement, Listen. Open one and
   small versions of the real machines are inside, with their names. Drag one
   onto the wall, or click or tap it to hang it in free space.
8. **Put away:** drag a machine back to the drawers. They open to receive it, and
   it's clear it will go. The × on machines goes. Delete works on a focused one.
9. **Drop a machine on a cable** and it wires itself into the middle, when it has
   a matching in and out. The cable shows it's ready before you let go.

**Safety**

10. **Undo and redo:** Ctrl+Z and Ctrl+Shift+Z (Cmd on a Mac) for cables, machines,
    moves, Tidy, and turned controls, where one turn is one step. Undoing a put-away
    restores its settings and cables. Removing something also offers Undo in the
    notice, for touch. Undo must not restart sound that didn't change.
11. **Everything saves itself.** Reloading brings back the wall as it was. New
    starts another wall and keeps the last. The unsaved-changes questions go. Old
    saves appear as walls.

**Less on screen**

12. The top bar is Mains, the wall's name (click to rename) and one Menu: walls,
    new, share, Tidy, board, hide cables. Double-click empty wall to see
    everything; double-click again to come back. Phones keep Whole wall.

**Touch.** Every gesture has a touch form that doesn't fight panning: drag from a
jack, pull a plug, tap or drag from a drawer, hold a machine to lift it.

**Out.** Merging or renaming machines, new controls (both 15), new sounds.

**Creates**
```ts
// src/lib/rack/, no DOM, tested
canConnect(from: PortRef, to: PortRef): boolean;
fits(port: PortRef): string[];                                // module types for the tray
insertInto(connectionId: string, moduleId: string): boolean;  // false = no fit, unchanged
history: { undo(): void; redo(): void; readonly canUndo: boolean; readonly canRedo: boolean };
// manifest gains
drawer: 'play' | 'voices' | 'shape' | 'dirt' | 'space' | 'movement' | 'listen';
```

**Done when.** From an empty wall, a five-machine patch is built without opening a
drawer more than once, then a machine is spliced in, a cable moved, one unplugged,
a machine put away, and all of it undone. By mouse, and by touch.

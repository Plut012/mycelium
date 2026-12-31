# 04 Fast patching

**Goal.** Adding an idea to a patch takes one gesture.

**Read.** `docs/vision/patching.md`, `src/lib/modules/registry.ts`,
`src/lib/ui/ModuleBrowser.svelte`, and `placing.ts` and `patching.svelte.ts` in
`src/lib/rack/`.

**Scope**
1. **Search:** a field over the module list, matching name, category and
   description. `/` focuses it and Enter adds the top result, unless a playable
   keyboard module is using the keys or a text field has focus.
2. **Insert on a cable:** with a cable selected, choosing a module splices it
   in: A→B becomes A→new→B. Dragging a placed, unconnected module onto a cable
   does the same. Only modules with a matching input and output are offered.
3. **Compatible ports:** while patching, highlight ports that can accept the
   cable and refuse mismatched types. The rack doesn't check types today.
4. **Add beside:** with a module selected, a new one lands next to it and is
   connected when there is exactly one obvious audio connection.
5. Group the browser by what things are for **(proposed)**: Play, Sound, Shape,
   Pedals, Space, Modulate, Route.

6. Fix two leftovers that get in the way of patching: the OUT jacks on Squeezer
   and ARP-87 are cut off by the panel edge, and long cables sag so far that they
   cross other modules or leave the screen. Limit the sag.

**Out.** Undo, multi-select, cables that reroute themselves.

**Creates**
```ts
// Rack
canConnect(from: PortRef, to: PortRef): boolean;
insertInto(connectionId: string, moduleId: string): boolean; // false = no fit, unchanged
```

**Uses**
```ts
disconnectPorts(connectionId: string): void;          // store, existing
PatchCable: selected?, onSelect?, onRemove?;          // from 02
arrange(modules, connections): Map<string, {x, y}>;   // from 03
```

**Done when.** Audio Input → Squeezer → Wah → Hammertone → Output is built from
empty in under a minute, then a delay is spliced in without touching a port.

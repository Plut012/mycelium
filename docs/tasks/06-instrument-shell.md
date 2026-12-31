# 06 Instrument shell

**Goal.** A patch can have a face, and you can flip between the two.

**Read.** `docs/vision/instruments.md`, `docs/vision/travel.md`.

**Scope**
1. The interface below, in `src/lib/faces/`, with an index.
2. The app opens on a home screen: instruments with faces, your saves, and
   "empty rack". Instruments made for the device in hand come first; the others
   still open. Share links still open directly.
3. A full-screen play view that mounts the face, with a small control to flip to
   the rack and back. Audio never stops or restarts when flipping.
   The play view sits outside the rack's zoomed canvas and fills the screen even
   without the browser's full-screen API, which some phones lack. Today's PLAY
   overlays sit inside the canvas, so there they come out oversized with EXIT
   off-screen.
4. Editing the patch keeps the face. If a module the face needs is removed, say
   which one is missing rather than crash.
5. Saves remember their instrument through `RackState.instrumentId`.
6. A shared signal helper so faces react to real audio, dropping frames before
   it affects sound.
7. Set up the showcase (see the `showcase` skill) with a plain test face.

**Out.** The real faces (07, 08), a face editor, third-party faces.

**Creates**
```ts
interface Instrument {
  id: string; name: string; description: string;
  device: 'phone' | 'laptop';      // what it was designed for
  starter: Starter;
  requires: string[];              // starter keys the face needs
  face: Component<FaceProps>;
}
interface FaceProps {
  engines: Record<string, ModuleEngine>;   // by starter key
  signal: { level(): number; spectrum(): Uint8Array };  // final output
  openPatch: () => void;
}
// RackState gains
instrumentId?: string;
keys?: Record<string, string>;     // starter key -> module id
```

**Uses**
```ts
interface Starter { id; name; description; modules; connections } // from 03
engine.setParameter / getParameter                                // from 01
```

**Done when.** A plain test face plays the Duet starter, flips to the rack and
back mid-note without a click or gap, and survives save and reload.

# Mycelium

A travelling music studio in a browser. Build a signal path from modules and
cables, and play it with a laptop keyboard or a phone.

See [the vision](docs/vision.md) for where it's going and
[the plan](docs/tasks/00-plan.md) for what's next.

## Run it

```bash
./run.sh         # installs, serves on port 8001, prints an address for your phone
```

Needs Node 20 or newer. Also: `npm run build`, `npm run check` (types) and
`npm test`.

To see and feel every machine on its own, open `/showcase`.

With Docker: `docker build -t mycelium . && docker run -p 8080:80 mycelium`

## What's in it

| Drawer | Machines |
|---|---|
| Play | Duet, Hex Keys, Hex Qwerty |
| Voices | Oscillator, Sampler, Tin Voice, Audio In |
| Shape | Filter, Wah, Compressor, Gain |
| Dirt | Overdrive, Fuzz, Tape Wear |
| Space | Echo, Room, Shimmer |
| Movement | LFO, Envelope, Rhythm, Arpeggiator |
| Listen | Scope, Output |

An empty rack offers three instruments to start from: Duet and Hex Keys for a
phone, Hex Qwerty for a laptop. Play on the front of each machine, or fill the
screen with Duet's or Hex Keys' PLAY button, or Scope's FULL. Hex Qwerty also plays from your
keyboard.

Round knobs turn smoothly. Ivory pointers clunk between printed settings: drag one,
scroll it, or press the setting you want. Switches can be tapped or thrown.

Machines hang on a peg wall, navy or cream, and wait in the drawers along the bottom.

| To | With a mouse | With a finger |
|---|---|---|
| Hang a machine | Open a drawer, drag one out or click it | The same |
| Move one | Drag its paint | Hold it, then drag |
| Put one away | Drag it to the drawers | The same |
| Plug in | Drag from a jack to another, or click both | The same |
| Add what fits | Let a new cable go over bare wall and choose | The same |
| Unplug | Right-click the cable, or pull its plug out | Pull its plug out |
| Put a machine in a cable | Drop it on the cable | The same |
| Undo, redo | Ctrl+Z, Ctrl+Shift+Z | In the menu |
| See everything, and go back | Double-click bare wall | Whole wall, at the top |

By keyboard: Tab reaches machines, jacks and cables. Enter on a jack picks up a cable;
Enter on the same jack again, or on a cable, shows what fits. Arrows move a machine,
Delete takes away what has the focus, and Home shows everything.

Walls save themselves in this browser. The menu has the others, a new one, a link to
share, and Tidy, which arranges machines so signal reads left to right and hangs long
cables over pegs. Click the wall's name to rename it.

## Adding a module

Each is a folder in `src/lib/modules/` with a manifest, an engine and a front. See [the architecture](docs/architecture.md).

## Older work

Removed parts are kept at git tags: the Scroll and Tape players and the original
vision at `archive/pre-refocus`; the presets, Keyboard, Fretboard, Tin Keys and
Compass at `archive/pre-instruments`; Freeze at `archive/freeze`; the separate delays,
reverbs and drives at `archive/pre-merge`. Walls that used those open with Echo, Room and
Overdrive, and sound the same. Finished build plans are in `docs/archive/`.

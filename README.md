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

| For | Modules |
|---|---|
| Playing | Duet, Hex Keys, Hex Qwerty |
| Sound | Oscillator, Sampler, Tin Voice, Audio Input |
| Pedals | Squeezer, King of Tone, Bluesbreaker, Rust Bucket, Wah, ARP-87, Hammertone |
| Shape and space | Filter, Delay, Reverb, X-Factor, Halo |
| Notes and modulation | Bloom, Euclid, LFO, Envelope |
| Utility | Gain, Monitor, Output |

An empty rack offers three instruments to start from: Duet and Hex Keys for a
phone, Hex Qwerty for a laptop. Play on the front of each machine, or fill the
screen with Duet's or Hex Keys' PLAY button, or Monitor's FULL. Hex Qwerty also plays from your
keyboard.

Machines hang on a peg wall, navy or cream. Drag one by its paint to move it; on
a phone, hold it first. Drag the bare wall to look around. On a phone, tap a
machine twice to come closer.

To patch, click one port and then another. To unplug, click a cable, then its ×
or press Delete. Tidy arranges the rack so signal reads left to right, and
hangs long cables over pegs to keep them off the dials. Save, Load, New and Share are
in the header too; saves stay in this browser.

## Adding a module

Each is a folder in `src/lib/modules/` with a manifest, an engine and a UI
component. See [the architecture](docs/architecture.md).

## Older work

Removed parts are kept at git tags: the Scroll and Tape players and the original
vision at `archive/pre-refocus`; the presets, Keyboard, Fretboard, Tin Keys and
Compass at `archive/pre-instruments`; Freeze at `archive/freeze`. Finished build plans are in `docs/archive/`.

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

With Docker: `docker build -t mycelium . && docker run -p 8080:80 mycelium`

## What's in it

| For | Modules |
|---|---|
| Playing | Keyboard, Hex Keys, Hex Qwerty, Fretboard, Duet, Tin Keys |
| Sound | Oscillator, Sampler, Tin Voice, Audio Input |
| Pedals | Squeezer, King of Tone, Bluesbreaker, Rust Bucket, Wah, ARP-87, Hammertone |
| Shape and space | Filter, Delay, Reverb, X-Factor, Freeze, Halo |
| Notes and modulation | Compass, Bloom, Euclid, LFO, Envelope |
| Utility | Gain, Monitor, Output |

Load a preset from the header to start playing. Presets are being replaced by
three instruments: Duet and Hex Keys for the phone, Hex Qwerty for the laptop.

To patch, click one port and then another. To unplug, click a cable, then its ×
or press Delete. Save, Load, New and Share are in the header; saves stay in this
browser.

**Known problem:** by touch, a knob turns once, then an off-screen slider opens
and swallows the next touch.

## Adding a module

Each is a folder in `src/lib/modules/` with a manifest, an engine and a UI
component. See [the architecture](docs/architecture.md).

## Older work

The Scroll and Tape players and the original vision are kept at the git tag
`archive/pre-refocus`. Finished build plans are in `docs/archive/`.

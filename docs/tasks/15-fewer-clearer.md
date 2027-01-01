# 15 Fewer, clearer machines

**Goal.** Each machine has one job and a name that says what it is. Controls tell
you by their shape how they move.

**Read.** `docs/design.md`, `docs/reference/pedalboard-signal-path.md`,
`src/lib/ui/machine/`, `src/lib/modules/archived.ts`.

**Machines** (agreed)

| Now | Becomes |
|---|---|
| King of Tone + Bluesbreaker | Overdrive, with a selector for the two voices |
| Rust Bucket | Fuzz |
| ARP-87 + Delay | Echo |
| Hammertone + Reverb | Room |
| Squeezer | Compressor |
| X-Factor | Tape Wear |
| Halo | Shimmer |
| Euclid | Rhythm |
| Bloom | Arpeggiator |
| Monitor | Scope |

1. Merging keeps the sounds. Echo must still reach the old Delay's two seconds and
   its dry/wet range; Room must still reach Reverb's sizes and decay. If one can't
   without a change you can hear, stop and raise it.
2. Saves and links that use the old machines open as the new ones, with their
   settings and cables carried over and the same sound. Test each.
3. Shimmer's own "Shimmer" switch needs another name. Real product and brand names
   go from names, descriptions and lettering. Code may keep them in comments that
   explain where a voicing comes from.

**Controls** (agreed in principle; specific parts are **(proposed)**)

4. No footswitches, and no stomp-box castings: these are lab machines like the
   rest. Heavy, chunky switches put them in and out of circuit, with a lamp.
5. Two kinds of knob that can't be confused. A round knurled one turns smoothly. A
   pointer knob clunks between settings, rests only on them, and is used for every
   control that chooses: scale, root, octave, voice, ratio, room.
6. A knife switch for Fuzz, a red safety cover over Echo's runaway, and a
   thumbwheel for whole numbers **(proposed)**. One dramatic control per machine at
   most.

**Out.** Themes with wilder names, plug-in parts, a glowing valve: later.

**Done when.** Someone who has never seen Mycelium can say what each machine does
from its name, and which knobs click, before touching them.

# 09 Clean guitar input

**Goal.** A plugged-in guitar arrives unprocessed and with as little delay as
the browser allows.

**Read.** `docs/vision/travel.md`, `src/lib/modules/audio-input/`.

**The problem today.** The module asks for `{ audio: true }`, which leaves echo
cancellation, noise suppression and automatic gain to browser defaults. It has
no device choice, and stays silent without explanation if permission is denied.

**Scope**
1. Request `echoCancellation`, `noiseSuppression` and `autoGainControl` as
   false, then read back `track.getSettings()` and show if one was not honoured.
2. Device picker, remembered between visits, surviving unplug and replug.
3. Input level meter with a clip light.
4. Clear states: asking, live, denied, no device.
5. Create the `AudioContext` with `latencyHint: 'interactive'` and show the
   estimated output delay.
6. A "Guitar" starter: input → Compressor, Overdrive, Echo, Room → output, starting at a low level and
   warning about feedback through speakers.

**Out.** Recording, looping, a tuner.

**Creates.** Module type `audio-input` keeps its id and `audio_out` port, and
gains a `device` parameter.

**Uses**
```ts
engine.getParameter / setParameter    // from 01
interface Starter                     // from 03
```

**Done when.** The user plays guitar through a chain of machines and says it
is playable. Note the measured delay per device in the README.

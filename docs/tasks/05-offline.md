# 05 Offline

**Goal.** After one visit online, the app and the sounds you use work with no
network.

**Read.** `docs/vision/travel.md`, `src/lib/instruments/`, `svelte.config.js`.

**The problem today.** There is no service worker or web manifest. The piano
streams from `tonejs.github.io` and the brass from `gleitz.github.io`; decoded
samples live only in memory.

**Scope**
1. A SvelteKit service worker that precaches the built app. New versions take
   over on the next launch, never while someone is playing.
2. A web manifest and icons, so it installs on phone and laptop. There is no
   `static/` folder yet and `app.html` points at a missing favicon.
3. Keep fetched sample files in Cache Storage, read before the network.
4. The sampler marks each instrument as available offline or not, with a
   "keep offline" action and its size.
5. When a sample can't load, say so and fall back to a built-in tone.

**Out.** Bundling samples in the repo (10 decides that), syncing saves.

**Creates**
```ts
// src/lib/instruments/offline.ts
isOffline(packId: string): Promise<boolean>;   // true = stored on this device
keepOffline(packId: string, onProgress?: (done: number, total: number) => void): Promise<void>;
```

**Uses**
```ts
instrumentPacks: Record<string, InstrumentPack>;  // src/lib/instruments/index.ts
sampler parameter 'instrument'                    // from 01
```

**Done when.** From the production build, visited once: with the network off,
reload, load Chamber, then Hex Qwerty with the piano sound, and both play.
Service workers need HTTPS or localhost, so a phone can't test this over plain
LAN HTTP. Sort out an HTTPS route first and write it in the README.

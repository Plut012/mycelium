# 11 Open-source release

**Goal.** Someone else can find it, run it and trust it.

**Read.** `docs/vision.md`, including its open questions.

**Decide with the user first**
- The licence, and what if anything stays separate to sell. Settle this before
  accepting outside contributions.
- New names for modules that use real product names: King of Tone, Bluesbreaker,
  Hammertone, and possibly ARP-87. Descriptions also mention Ross, Dyna, Walrus,
  Fender and Throne of Tone.

**Scope**
1. Add the licence file and a third-party notices file.
2. Rename the modules. Map old ids to new so existing saves and links open.
3. Check each sample pack's licence at its source; the in-code notes are
   unverified. Add credits. Decide whether to host the samples ourselves.
4. Check the git history for anything private before the repo goes public,
   including names and emails in commits and docs.
5. README: what it is, a recording of someone playing, how to run it, how to
   add a module.
6. Automatic check, tests and build on every push.
7. A public hosted build over HTTPS.

**Out.** Payments, accounts, a plugin marketplace.

**Creates**
```ts
MODULE_ALIASES: Record<string, string>;   // old id -> new id, applied on load
```

**Uses.** `RackState` (`src/lib/engine/Rack.ts`); offline support from 05.

**Done when.** Someone who has never seen it runs it from the README alone.

Making the repo public is the user's step.

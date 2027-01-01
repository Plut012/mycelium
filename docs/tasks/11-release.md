# 11 Open-source release

**Goal.** Someone else can find it, run it and trust it.

**Read.** `docs/vision.md`, including its open questions.

**Decide with the user first**
- The licence, and what if anything stays separate to sell. Settle this before
  accepting outside contributions.
- Tin Voice's name, if The Tin should go unmentioned. The product names went in task 15;
  code comments still say where a voicing comes from.

**Scope**
1. Add the licence file and a third-party notices file.
2. If a module is renamed, map it in `src/lib/modules/renamed.ts` so saves and links open.
3. Check each sample pack's licence at its source; the in-code notes are
   unverified. Add credits. Decide whether to host the samples ourselves.
4. Check the git history for anything private before the repo goes public,
   including names and emails in commits and docs.
5. README: what it is, a recording of someone playing, how to run it, how to
   add a module.
6. Automatic check, tests and build on every push.
7. A public hosted build over HTTPS.

**Out.** Payments, accounts, a plugin marketplace.

**Uses.** `RackState` (`src/lib/engine/Rack.ts`); offline support from 05.

**Done when.** Someone who has never seen it runs it from the README alone.

Making the repo public is the user's step.

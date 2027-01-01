/**
 * Undo and redo. Each step is the whole patch as it was, which is small, and
 * going back changes only what differs, so the rest keeps sounding. Turning a
 * control is one step from when a hand lands on it until the hand lets go.
 */

import type { Patch } from '$lib/engine/Rack.js';
import { bringBack, onRackChange, patchNow } from '$lib/store/rack.svelte.js';
import { notice } from './notice.svelte.js';

/** From the keyboard, presses closer together than this are one turn, in ms. */
const ONE_TURN = 600;
const MOST_STEPS = 300;

let past = $state.raw<Patch[]>([]);
let future = $state.raw<Patch[]>([]);
let now: Patch = patchNow();

/** Controls being turned: the patch with their latest values. */
let turning = $state.raw<{ control: string; patch: Patch } | null>(null);
let sameTask = false;
let idle: ReturnType<typeof setTimeout> | undefined;
/** Hands on controls, by pointer. */
const hands = new Set<number>();

const same = (a: Patch, b: Patch) => JSON.stringify(a) === JSON.stringify(b);

function step(next: Patch): void {
  if (same(now, next)) return;
  past = [...past.slice(1 - MOST_STEPS), now];
  future = [];
  now = next;
}

/** Whatever was being turned is where it was meant to be. */
function settle(): void {
  clearTimeout(idle);
  if (!turning) return;
  const { patch } = turning;
  turning = null;
  step(patch);
}

onRackChange((change) => {
  if (change.kind === 'turned') {
    const control = `${change.moduleId} ${change.name}`;
    // One press can set two values at once, such as a sound and where it comes from
    if (turning && !hands.size && !sameTask && turning.control !== control) settle();
    const { modules, connections } = turning?.patch ?? now;
    turning = {
      control,
      patch: {
        modules: modules.map((m) => m.id === change.moduleId
          ? { ...m, parameters: { ...m.parameters, [change.name]: change.value } } : m),
        connections,
      },
    };
    sameTask = true;
    queueMicrotask(() => { sameTask = false; });
    clearTimeout(idle);
    if (!hands.size) idle = setTimeout(settle, ONE_TURN);
  } else if (change.kind === 'changed') {
    settle();
    step(patchNow());
  } else if (change.kind === 'opened') {
    clearTimeout(idle);
    turning = null;
    past = [];
    future = [];
    now = patchNow();
  }
});

function go(from: Patch[], to: Patch[]): [Patch[], Patch[]] | null {
  if (!from.length) return null;
  const next = from.at(-1)!;
  const left: [Patch[], Patch[]] = [from.slice(0, -1), [...to, now]];
  now = next;
  bringBack(next);
  return left;
}

export const history = {
  undo(): void {
    settle();
    const moved = go(past, future);
    if (moved) [past, future] = moved;
  },
  redo(): void {
    settle();
    const moved = go(future, past);
    if (moved) [future, past] = moved;
  },
  get canUndo() { return past.length > 0 || turning !== null; },
  get canRedo() { return future.length > 0 && turning === null; },

  /** A hand landed on a control. Until it lifts, whatever it does is one step. */
  hold(pointerId: number): void {
    if (!hands.size) settle();
    hands.add(pointerId);
  },
  release(pointerId: number): void {
    if (hands.delete(pointerId) && !hands.size) settle();
  },

  /** Say what was just removed, and offer it back for as long as it was the last thing done. */
  offer(text: string): void {
    const offered = now;
    const offer = { text, action: { label: 'Undo', run: () => { if (now === offered) history.undo(); } } };
    notice.say(offer);
    const stop = onRackChange(() => {
      stop();
      if (notice.current === offer) notice.dismiss();
    });
  },
};

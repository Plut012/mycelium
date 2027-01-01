/** Hands on controls. What they turn is one step to undo, and cables across them fade. No looks. */

import { SvelteMap } from 'svelte/reactivity';
import type { Area } from './cable.js';
import { history } from './history.svelte.js';

/** The control under each hand, on the wall. */
const areas = new SvelteMap<number, Area>();

export const hands = {
  get areas(): Area[] { return [...areas.values()]; },
  /** `turns` is false for playing surfaces: a held note isn't a turned control. */
  press(pointerId: number, area: Area | null, turns: boolean): void {
    if (area) areas.set(pointerId, area);
    if (turns) history.hold(pointerId);
  },
  lift(pointerId: number): void {
    areas.delete(pointerId);
    history.release(pointerId);
  },
};

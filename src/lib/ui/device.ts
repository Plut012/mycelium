import { MediaQuery } from 'svelte/reactivity';

/** A phone or tablet: the main pointer is a finger. */
export const touchFirst = new MediaQuery('(pointer: coarse)');

const small = new MediaQuery('(max-width: 640px)');
const low = new MediaQuery('(max-height: 520px)');

/** How big machines are in their drawers. All the same, so their sizes stay true to each other. */
export const DRAWER_SCALE = {
  get current() { return low.current ? 0.2 : small.current ? 0.25 : 0.3; },
};

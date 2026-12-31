import { MediaQuery } from 'svelte/reactivity';

/** A phone or tablet: the main pointer is a finger. */
export const touchFirst = new MediaQuery('(pointer: coarse)');

/** Too narrow for the module list and the rack side by side. */
export const narrow = new MediaQuery('(max-width: 640px)');

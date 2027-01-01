import type { Component } from 'svelte';
import Shimmer from './Shimmer.svelte';

export interface Exhibit {
  id: string;
  title: string;
  /** What to do, and what to notice. */
  notice: string;
  view: Component;
}

/** Every exhibit, in the order they're listed. Described in docs/showcase.md. */
export const exhibits: Exhibit[] = [
  {
    id: 'shimmer',
    title: 'The Shimmer switch',
    notice: "Bow a string, let go, and throw Halo's Shimmer switch while the tail rings. The lamp says it's on. The needle falls only as the sound does.",
    view: Shimmer,
  },
];

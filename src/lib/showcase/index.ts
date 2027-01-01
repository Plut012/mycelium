import type { Component } from 'svelte';
import FreezeLever from './FreezeLever.svelte';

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
    id: 'freeze',
    title: 'The Freeze lever',
    notice: 'Hold the string (or keys A to K), pull the lever, let go. The needle keeps moving because the sound does.',
    view: FreezeLever,
  },
];

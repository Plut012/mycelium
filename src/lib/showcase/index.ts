import type { Component } from 'svelte';
import Controls from './Controls.svelte';
import Machines from './Machines.svelte';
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
    title: 'Climbing by octaves',
    notice: "Bow a string, let go, and throw Shimmer's Octave up switch while the tail rings. The lamp says it's on. The needle falls only as the sound does.",
    view: Shimmer,
  },
  {
    id: 'controls',
    title: 'What your hands find',
    notice: 'Turn the round knob: it goes anywhere. Turn the pointers: they resist, drop into a setting and stay. Press a printed setting to go straight to it, or scroll. Throw everything else, slowly and fast, and let go halfway.',
    view: Controls,
  },
  {
    id: 'machines',
    title: 'Every machine',
    notice: 'Switch the mains on and try anything. A plucked note runs through each machine that takes sound, so its meters have something to read. You only see it.',
    view: Machines,
  },
];

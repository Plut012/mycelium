<script lang="ts">
  import type { MachineProps } from '$lib/ui/machine/index.js';
  import KingModule, { type Livery } from '../king-of-tone/Module.svelte';
  import type { BluesbreakerEngine } from './engine.js';
  import { bluesbreakerManifest as manifest } from './manifest.js';

  let props: MachineProps<BluesbreakerEngine> = $props();

  // King's sibling: the same controls, in blue and steel, with a break where he has a crown
  const livery: Livery = {
    manifest,
    paint: '#86b4e0',
    print: '#17142b',
    shapes: [
      { points: '0,0 62,0 0,38', fill: '#9fc6ea' },
      { points: '0,57 16,53 27,59 41,52.5 52,58 70,53 81,58.5 100,53 100,63 86,66 74,61.5 58,67 44,61.5 30,66.5 15,61 0,64.5', fill: '#3a62b4' },
      { points: '0,64.5 15,61 30,66.5 44,61.5 58,67 74,61.5 86,66 100,63 100,100 0,100', fill: '#6c9fd2' },
    ],
    metal: 'steel',
    sizes: [62, 48],
  };
</script>

<KingModule {...props} {livery} />

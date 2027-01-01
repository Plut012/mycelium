<script lang="ts">
  import { Dial, Needle, Plate, type MachineProps } from '$lib/ui/machine/index.js';
  import type { OutputEngine } from './engine.js';
  import { outputManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<OutputEngine> = $props();

  let volume = $state(engine.getParameter<number>('volume'));
</script>

<Plate
  {manifest}
  {...mount}
  maker="Mind your ears"
  paint="#f7e0b0"
  print="#17142b"
  shapes={[
    { points: '0,0 100,0 0,46', fill: '#fdf1d2' },
    { points: '100,58 100,100 0,100', fill: '#f09bbd' },
  ]}
>
  <div class="face">
    <Needle analyser={engine.getAnalyserNode()} label="To speakers" {powered} />
    <Dial value={volume} min={0} max={1} label="Volume" size={96} onChange={(v) => { volume = v; engine.setParameter('volume', v); }} />
  </div>
</Plate>

<style>
  .face { display: grid; justify-items: center; gap: 2px; padding-top: 6px; }
  .face > :global(figure) { width: 284px; }
</style>

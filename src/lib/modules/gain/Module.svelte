<script lang="ts">
  import { Dial, Needle, Plate, type MachineProps } from '$lib/ui/machine/index.js';
  import type { GainEngine } from './engine.js';
  import { gainManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<GainEngine> = $props();

  let gain = $state(engine.getParameter<number>('gain'));
</script>

<Plate
  {manifest}
  {...mount}
  stacked
  maker="More"
  paint="#f0836a"
  print="#17142b"
  shapes={[
    { points: '0,0 100,0 0,30', fill: '#f6a18b' },
    { points: '0,100 100,40 100,100', fill: '#e8694f' },
  ]}
>
  <div class="face">
    <Needle analyser={engine.getAnalyserNode()} label="Out" {powered} />
    <Dial value={gain} min={0} max={2} label="Gain" size={78} onChange={(v) => { gain = v; engine.setParameter('gain', v); }} />
  </div>
</Plate>

<style>
  .face { display: flex; flex-direction: column; align-items: center; justify-content: space-between; height: 100%; padding: 2px 0 0; }
  .face > :global(figure) { width: 160px; }
</style>

<script lang="ts">
  import { Dial, Lamp, Lever, Needle, Plate, type MachineProps } from '$lib/ui/machine/index.js';
  import type { FreezeEngine } from './engine.js';
  import { freezeManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<FreezeEngine> = $props();

  let frozen = $state(engine.getParameter<number>('freeze') > 0.5);
  let bed = $state(engine.getParameter<number>('bed_level'));
</script>

<Plate
  {manifest}
  {...mount}
  maker="Time holder"
  paint="#36a898"
  print="#17142b"
  shapes={[
    { points: '0,58 100,20 100,0 62,0 0,24', fill: '#5cc4ae' },
    { points: '0,100 0,70 100,32 100,56 38,100', fill: '#f09bbd' },
    { points: '38,100 100,56 100,100', fill: '#f7e0b0' },
  ]}
>
  <div class="face">
    <div class="left">
      <Needle analyser={engine.getAnalyserNode()} label="Level out" {powered} />
      <div class="low">
        <Dial value={bed} min={0} max={1} label="Held" size={92} metal="steel" onChange={(v) => { bed = v; engine.setParameter('bed_level', v); }} />
        <Lamp lit={powered && frozen} label="Holding" />
      </div>
    </div>
    <Lever on={frozen} label="Freeze" off="Free" held="Hold" onChange={(on) => { frozen = on; engine.setParameter('freeze', on ? 1 : 0); }} />
  </div>
</Plate>

<style>
  .face { display: flex; align-items: center; gap: 14px; height: 100%; padding-top: 4px; }
  .left { flex: 1; min-width: 0; }
  .low { display: flex; align-items: center; justify-content: space-between; margin: 24px 18px 0 0; }
</style>

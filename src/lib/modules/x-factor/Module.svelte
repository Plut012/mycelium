<script lang="ts">
  import { Dial, Lamp, Needle, Plate, type MachineProps } from '$lib/ui/machine/index.js';
  import type { XFactorEngine } from './engine.js';
  import { xFactorManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<XFactorEngine> = $props();

  let x = $state(engine.getParameter<number>('x'));
</script>

<Plate
  {manifest}
  {...mount}
  maker="Wear & drift"
  paint="#3f49ae"
  print="#fdf1d2"
  shapes={[
    { points: '0,100 0,40 100,0 100,46', fill: '#4a52b6' },
    { points: '0,100 100,46 100,100', fill: '#2c317f' },
  ]}
>
  <div class="face">
    <Dial value={x} min={0} max={1} label="Wear" size={126} onChange={(v) => { x = v; engine.setParameter('x', v); }} />
    <div class="side">
      <Needle analyser={engine.getDriftAnalyser()} label="Drift" shows="swing" {powered} />
      <div class="power"><Lamp lit={powered} label="Power" colour="amber" /> Power</div>
    </div>
  </div>
</Plate>

<style>
  .face { display: flex; align-items: center; justify-content: space-between; height: 100%; }
  .side { display: grid; gap: 26px; width: 176px; }
  .power { display: flex; align-items: center; gap: 12px; padding-left: 4px; font-size: 13px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; }
</style>

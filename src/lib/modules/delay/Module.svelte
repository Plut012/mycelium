<script lang="ts">
  import { Dial, Needle, Plate, type MachineProps } from '$lib/ui/machine/index.js';
  import type { DelayEngine } from './engine.js';
  import { delayManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<DelayEngine> = $props();

  let delayTime = $state(engine.getParameter<number>('delayTime'));
  let feedback = $state(engine.getParameter<number>('feedback'));
  let mix = $state(engine.getParameter<number>('mix'));
</script>

<Plate
  {manifest}
  {...mount}
  maker="Say that again"
  paint="#9a88d0"
  print="#17142b"
  shapes={[
    { points: '0,64 0,18 46,0 74,0', fill: '#c3b6ea' },
    { points: '0,90 0,76 92,0 100,0 100,8', fill: '#b6a7e2' },
    { points: '12,100 0,100 100,18 100,26', fill: '#aa9adb' },
    { points: '38,100 32,100 100,44 100,49', fill: '#a292d6' },
  ]}
>
  <div class="face">
    <div class="left">
      <Needle analyser={engine.getEchoAnalyser()} label="Echoes" {powered} />
      <div class="pair">
        <Dial value={feedback} min={0} max={0.95} print={(v) => String(v).replace(/^0(?=.)/, '')} label="Repeats" size={54} onChange={(v) => { feedback = v; engine.setParameter('feedback', v); }} />
        <Dial value={mix} min={0} max={1} label="Mix" size={54} metal="steel" onChange={(v) => { mix = v; engine.setParameter('mix', v); }} />
      </div>
    </div>
    <Dial value={delayTime} min={0} max={2} label="Time" unit=" s" size={92} onChange={(v) => { delayTime = v; engine.setParameter('delayTime', v); }} />
  </div>
</Plate>

<style>
  .face { display: flex; align-items: center; justify-content: space-between; height: 100%; padding-bottom: 4px; }
  .left { display: grid; gap: 16px; width: 164px; }
  .pair { display: flex; justify-content: space-between; }
</style>

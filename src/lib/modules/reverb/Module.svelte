<script lang="ts">
  import { Dial, Needle, Plate, PushKeys, type MachineProps } from '$lib/ui/machine/index.js';
  import type { ReverbEngine } from './engine.js';
  import { reverbManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<ReverbEngine> = $props();

  let size = $state(engine.getParameter<string>('size'));
  let decay = $state(engine.getParameter<number>('decay'));
  let mix = $state(engine.getParameter<number>('mix'));
  let damping = $state(engine.getParameter<number>('damping'));

  const sizes = [
    { id: 'small', name: 'Small' },
    { id: 'medium', name: 'Medium' },
    { id: 'large', name: 'Large' },
    { id: 'hall', name: 'Hall' },
  ];
</script>

<!-- A long empty room, seen from the door -->
<Plate
  {manifest}
  {...mount}
  maker="Nobody in"
  paint="#8fb3cb"
  print="#17142b"
  shapes={[
    { points: '0,0 100,0 64,38 36,38', fill: '#a9c8db' },
    { points: '0,100 100,100 64,60 36,60', fill: '#78a0bc' },
    { points: '100,0 100,100 64,60 64,38', fill: '#9cbed3' },
    { points: '36,38 64,38 64,60 36,60', fill: '#b9d3e2' },
  ]}
>
  <div class="face">
    <div class="top">
      <Needle analyser={engine.getAnalyserNode()} label="Level out" {powered} />
      <PushKeys options={sizes} value={size} label="Room size" onChange={(s) => { size = s; engine.setParameter('size', s); }} />
    </div>
    <div class="dials">
      <Dial value={decay} min={0.1} max={6} label="Decay" unit=" s" size={78} onChange={(v) => { decay = v; engine.setParameter('decay', v); }} />
      <Dial value={mix} min={0} max={1} label="Mix" size={58} onChange={(v) => { mix = v; engine.setParameter('mix', v); }} />
      <Dial value={damping} min={0} max={1} label="Damp" size={58} metal="steel" onChange={(v) => { damping = v; engine.setParameter('damping', v); }} />
    </div>
  </div>
</Plate>

<style>
  .face { display: flex; flex-direction: column; justify-content: space-between; height: 100%; padding: 4px 0 2px; }
  .top { display: grid; grid-template-columns: 158px 1fr; gap: 16px; align-items: center; }
  .dials { display: flex; align-items: flex-end; justify-content: space-between; }
</style>

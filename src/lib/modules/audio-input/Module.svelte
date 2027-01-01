<script lang="ts">
  import { onMount } from 'svelte';
  import { Dial, Lamp, Needle, Plate, type MachineProps } from '$lib/ui/machine/index.js';
  import type { AudioInputEngine, Mic } from './engine.js';
  import { audioInputManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<AudioInputEngine> = $props();

  let gain = $state(engine.getParameter<number>('gain'));
  let mic = $state<Mic>('asking');
  onMount(() => engine.onMic((now) => { mic = now; }));

  const words = { asking: 'Asking', live: 'Live', refused: 'No mic' };
</script>

<!-- Output's opposite number: the same cream, with the colour at the other end -->
<Plate
  {manifest}
  {...mount}
  stacked
  paint="#f7e0b0"
  print="#17142b"
  shapes={[
    { points: '0,0 100,0 100,46', fill: '#fdf1d2' },
    { points: '0,58 100,100 0,100', fill: '#7ccbb9' },
  ]}
>
  {#snippet foot()}
    <div class="mic"><Lamp lit={powered && mic === 'live'} label="Microphone" /><output>{words[mic]}</output></div>
  {/snippet}
  <div class="face">
    <Needle analyser={engine.getAnalyserNode()} label="Coming in" {powered} />
    <Dial value={gain} min={0} max={4} label="Gain" size={78} onChange={(v) => { gain = v; engine.setParameter('gain', v); }} />
  </div>
</Plate>

<style>
  .face { display: flex; flex-direction: column; align-items: center; justify-content: space-between; height: 100%; padding: 2px 0 4px; }
  .face > :global(figure) { width: 160px; }
  .mic { order: -1; height: 32px; display: flex; align-items: center; gap: 8px; font-size: 12.5px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; white-space: nowrap; }
</style>

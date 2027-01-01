<script lang="ts">
  import { Dial, Needle, Plate, PushKeys, type MachineProps } from '$lib/ui/machine/index.js';
  import type { LFOEngine } from './engine.js';
  import { lfoManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<LFOEngine> = $props();

  let rate = $state(engine.getParameter<number>('rate'));
  let depth = $state(engine.getParameter<number>('depth'));
  let waveform = $state(engine.getParameter<string>('waveform'));

  const waves = [
    { id: 'sine', name: 'Sine' },
    { id: 'triangle', name: 'Tri' },
    { id: 'sawtooth', name: 'Saw' },
    { id: 'square', name: 'Square' },
  ];
</script>

<Plate
  {manifest}
  {...mount}
  maker="Slow hands"
  paint="#1f5f6b"
  print="#fdf1d2"
  shapes={[
    { points: '0,0 100,0 100,30 50,62 0,30', fill: '#27707d' },
    { points: '0,100 0,76 50,46 100,76 100,100', fill: '#184d59' },
  ]}
>
  <div class="face">
    <Needle analyser={engine.getAnalyserNode()} label="Swing" shows="swing" {powered} />
    <PushKeys options={waves} value={waveform} label="Waveform" onChange={(w) => { waveform = w; engine.setParameter('waveform', w); }} />
    <Dial value={rate} min={0.01} max={20} taper="log" label="Rate" unit=" Hz" size={82} onChange={(v) => { rate = v; engine.setParameter('rate', v); }} />
    <Dial value={depth} min={0} max={1} label="Depth" size={66} onChange={(v) => { depth = v; engine.setParameter('depth', v); }} />
  </div>
</Plate>

<style>
  .face { display: grid; grid-template-columns: 158px 1fr; gap: 0 18px; align-content: space-between; align-items: center; justify-items: center; height: 100%; padding: 4px 0 2px; }
  .face > :global(figure), .face > :global(.keys) { width: 100%; }
  .face > :global(.dial) { align-self: end; }
</style>

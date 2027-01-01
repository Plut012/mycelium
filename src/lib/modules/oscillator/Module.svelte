<script lang="ts">
  import { Dial, Plate, Scope, Selector, type MachineProps } from '$lib/ui/machine/index.js';
  import type { OscillatorEngine } from './engine.js';
  import { oscillatorManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<OscillatorEngine> = $props();

  const frequency = $derived(engine.getParameter<number>('frequency'));
  const detune = $derived(engine.getParameter<number>('detune'));
  const waveform = $derived(engine.getParameter<string>('waveform'));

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
  maker="One long note"
  paint="#36a898"
  print="#17142b"
  shapes={[
    { points: '0,0 62,0 0,44', fill: '#62c2b2' },
    { points: '0,100 0,74 25,46 25,74 50,46 50,74 75,46 75,74 100,46 100,100', fill: '#2c9688' },
  ]}
>
  <div class="face">
    <div class="scope"><Scope analyser={engine.getAnalyserNode()} label="The wave it's making" {powered} /></div>
    <div class="dials">
      <Dial value={frequency} min={20} max={20000} taper="log" label="Pitch" unit=" Hz" size={88} onChange={(v) => engine.setParameter('frequency', v)} />
      <Selector options={waves} value={waveform} label="Wave" size={58} onChange={(w) => engine.setParameter('waveform', w)} />
      <Dial value={detune} min={-100} max={100} label="Detune" unit=" ct" size={54} metal="steel" onChange={(v) => engine.setParameter('detune', v)} />
    </div>
  </div>
</Plate>

<style>
  .face { display: flex; flex-direction: column; justify-content: space-between; height: 100%; padding: 4px 0 0; }
  .scope { height: 74px; margin: 0 5px; }
  .dials { display: grid; grid-template-columns: 138px 1fr; align-items: center; justify-items: center; align-content: space-between; flex: 1; margin-top: 8px; }
  .dials > :global(:first-child) { grid-row: 1 / 3; }
</style>

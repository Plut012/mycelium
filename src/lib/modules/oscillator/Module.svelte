<script lang="ts">
  import { Dial, Plate, PushKeys, Scope, type MachineProps } from '$lib/ui/machine/index.js';
  import type { OscillatorEngine } from './engine.js';
  import { oscillatorManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<OscillatorEngine> = $props();

  let frequency = $state(engine.getParameter<number>('frequency'));
  let detune = $state(engine.getParameter<number>('detune'));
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
    <PushKeys options={waves} value={waveform} label="Waveform" columns={4} onChange={(w) => { waveform = w; engine.setParameter('waveform', w); }} />
    <div class="dials">
      <Dial value={frequency} min={20} max={20000} taper="log" label="Pitch" unit=" Hz" size={88} onChange={(v) => { frequency = v; engine.setParameter('frequency', v); }} />
      <Dial value={detune} min={-100} max={100} label="Detune" unit=" ct" size={58} metal="steel" onChange={(v) => { detune = v; engine.setParameter('detune', v); }} />
    </div>
  </div>
</Plate>

<style>
  .face { display: flex; flex-direction: column; justify-content: space-between; height: 100%; padding: 6px 0 6px; }
  .scope { height: 88px; margin: 0 5px; }
  .dials { display: flex; align-items: flex-end; justify-content: space-between; padding: 0 18px 0 22px; }
</style>

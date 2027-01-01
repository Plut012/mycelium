<script lang="ts">
  import { Dial, followInView, Glass, Plate, Selector, type MachineProps } from '$lib/ui/machine/index.js';
  import type { FilterEngine } from './engine.js';
  import { filterManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<FilterEngine> = $props();

  const frequency = $derived(engine.getParameter<number>('frequency'));
  const Q = $derived(engine.getParameter<number>('Q'));
  const type = $derived(engine.getParameter<string>('type'));

  const types = [
    { id: 'lowpass', name: 'Low' },
    { id: 'highpass', name: 'High' },
    { id: 'bandpass', name: 'Band' },
    { id: 'notch', name: 'Notch' },
  ];

  // What gets through: pitch runs across, from 20 Hz to 20 kHz, and loudness up
  const POINTS = 120;
  const pitches = Float32Array.from({ length: POINTS }, (_, i) => 20 * 1000 ** (i / (POINTS - 1)));
  const LOUDEST = 30; // dB at the top of the glass
  const QUIETEST = -42;
  const height = (gain: number) => ((LOUDEST - 20 * Math.log10(Math.max(gain, 1e-5))) / (LOUDEST - QUIETEST)) * 100;

  let glass: HTMLElement;
  let curve = $state('');

  // It follows the cutoff as it really is, with whatever is plugged into CV
  $effect(() => {
    if (!powered) return;
    return followInView(glass, () => {
      const next = [...engine.getResponse(pitches)].map((gain, i) =>
        `${((i * 100) / (POINTS - 1)).toFixed(1)} ${Math.min(112, height(gain)).toFixed(1)}`).join('L');
      if (next === curve) return false;
      curve = next;
      return true;
    });
  });
</script>

<Plate
  {manifest}
  {...mount}
  maker="Keeps what suits you"
  paint="#e37a3a"
  print="#17142b"
  shapes={[
    { points: '0,0 44,0 100,62 100,100 0,100', fill: '#f09a58' },
    { points: '0,52 30,52 72,100 0,100', fill: '#f5b56e' },
  ]}
>
  <div class="face">
    <div class="glass" bind:this={glass}>
      <Glass {powered} label="What gets through, from low to high">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {#each [100, 1000, 10000] as hz}<path d="M{(Math.log10(hz / 20) / 3) * 100} 0V100" class="grid" />{/each}
          <path d="M0 {height(1)}H100" class="grid zero" />
          {#if curve}
            <path d="M{curve}L100 120L0 120Z" class="through" />
            <path d="M{curve}" class="edge" />
          {/if}
        </svg>
        {#each [[100, '100'], [1000, '1k'], [10000, '10k']] as const as [hz, name]}
          <span style:left="{(Math.log10(hz / 20) / 3) * 100}%">{name}</span>
        {/each}
      </Glass>
    </div>
    <div class="dials">
      <Dial value={frequency} min={20} max={20000} taper="log" label="Cutoff" unit=" Hz" size={88} onChange={(v) => engine.setParameter('frequency', v)} />
      <Selector options={types} value={type} label="Lets through" size={58} onChange={(t) => engine.setParameter('type', t)} />
      <Dial value={Q} min={0.0001} max={30} label="Res" size={54} metal="steel" onChange={(v) => engine.setParameter('Q', v)} />
    </div>
  </div>
</Plate>

<style>
  .face { display: flex; flex-direction: column; justify-content: space-between; height: 100%; padding: 4px 0 0; }
  .glass { height: 74px; margin: 0 5px; }
  svg { display: block; width: 100%; height: 100%; }
  path { vector-effect: non-scaling-stroke; fill: none; }
  .grid { stroke: rgb(255 217 138 / 0.16); stroke-width: 1; }
  .zero { stroke: rgb(255 217 138 / 0.34); }
  .through { fill: rgb(255 174 46 / 0.24); }
  .edge { stroke: #ffe2a0; stroke-width: 2.6; stroke-linejoin: round; }
  .glass span { position: absolute; bottom: 2px; margin-left: 4px; font-size: 10.5px; font-weight: 600; color: #f3dcae; }
  .dials { display: grid; grid-template-columns: 138px 1fr; align-items: center; justify-items: center; align-content: space-between; flex: 1; margin-top: 8px; }
  .dials > :global(:first-child) { grid-row: 1 / 3; }
</style>

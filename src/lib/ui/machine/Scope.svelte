<script lang="ts">
  import { steadyWave } from '$lib/rack/trace.js';
  import { followInView } from './clock.js';
  import Glass from './Glass.svelte';

  type Props = {
    analyser: AnalyserNode | null;
    label: string;
    powered: boolean;
    /** How many samples to show. Left out, it fits a few turns of the wave. */
    span?: number;
  };
  let { analyser, label, powered, span }: Props = $props();

  const POINTS = 240;
  let frame: HTMLElement;
  let d = $state('M0 50 L100 50');

  $effect(() => {
    const source = powered ? analyser : null;
    if (!source) return;
    const samples = new Float32Array(source.fftSize);
    return followInView(frame, () => {
      source.getFloatTimeDomainData(samples);
      const wave = steadyWave(samples, POINTS, span);
      const next = wave.map((y, i) => `${i ? 'L' : 'M'}${((i * 100) / (POINTS - 1)).toFixed(1)} ${(50 - 42 * Math.max(-1.15, Math.min(1.15, y))).toFixed(1)}`).join('');
      if (next === d) return false; // it stands still
      d = next;
      return true;
    });
  });
</script>

<div class="scope" bind:this={frame}>
  <Glass {powered} {label}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {#each [20, 40, 60, 80] as x}<path d="M{x} 0V100" class="grid" />{/each}
      {#each [8, 29, 71, 92] as y}<path d="M0 {y}H100" class="grid" />{/each}
      <path d="M0 50H100" class="grid zero" />
      <path {d} class="glow" />
      <path {d} class="wave" />
    </svg>
  </Glass>
</div>

<style>
  .scope { height: 100%; }
  svg { display: block; width: 100%; height: 100%; }
  path { fill: none; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
  .grid { stroke: rgb(255 217 138 / 0.13); stroke-width: 1; }
  .zero { stroke: rgb(255 217 138 / 0.28); }
  .glow { stroke: rgb(255 174 46 / 0.28); stroke-width: 8; }
  .wave { stroke: #ffe2a0; stroke-width: 2.6; }
</style>

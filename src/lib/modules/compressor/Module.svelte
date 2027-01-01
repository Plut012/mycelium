<script lang="ts">
  import { Dial, MainSwitch, Needle, Plate, type Gauge, type MachineProps } from '$lib/ui/machine/index.js';
  import type { CompressorEngine } from './engine.js';
  import { compressorManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<CompressorEngine> = $props();

  const sustain = $derived(engine.getParameter<number>('sustain'));
  const level = $derived(engine.getParameter<number>('level'));
  const engaged = $derived(engine.getParameter<number>('engaged') > 0.5);

  /** How many dB it's holding the sound down by. Out of circuit, it holds nothing. */
  const MOST = 30;
  const squeeze: Gauge = {
    ticks: [0, 5, 10, 15, 20, 25, 30].map((db) => ({ at: db / MOST, text: db % 10 ? undefined : String(db) })),
    read: () => (engaged ? Math.min(1.05, -engine.getReduction() / MOST) : 0),
  };
</script>

<!-- It closes in from both sides -->
<Plate
  {manifest}
  {...mount}
  stacked
  maker="Hold still"
  paint="#f3d354"
  print="#17142b"
  shapes={[
    { points: '0,0 0,100 46,50', fill: '#e8bd33' },
    { points: '100,0 100,100 54,50', fill: '#e8bd33' },
    { points: '0,18 0,82 24,50', fill: '#dca428' },
    { points: '100,18 100,82 76,50', fill: '#dca428' },
  ]}
>
  <div class="face">
    <div class="left">
      <Needle gauge={squeeze} label="Squeeze" {powered} />
      <div class="dials">
        <Dial value={sustain} min={0} max={1} label="Sustain" size={64} onChange={(v) => engine.setParameter('sustain', v)} />
        <Dial value={level} min={0} max={1} label="Level" size={64} metal="steel" onChange={(v) => engine.setParameter('level', v)} />
      </div>
    </div>
    <MainSwitch on={engaged} label="Compressor" {powered} onChange={(on) => engine.setParameter('engaged', on ? 1 : 0)} />
  </div>
</Plate>

<style>
  .face { display: flex; justify-content: space-between; height: 100%; }
  .left { display: flex; flex-direction: column; justify-content: space-between; width: 196px; }
  .left > :global(figure) { width: 170px; margin: 0 auto; }
  .dials { display: flex; justify-content: space-between; }
</style>

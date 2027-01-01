<script lang="ts">
  import { Dial, Lamp, Needle, Plate, Stomp, type Gauge, type MachineProps } from '$lib/ui/machine/index.js';
  import type { SqueezerEngine } from './engine.js';
  import { squeezerManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<SqueezerEngine> = $props();

  const sustain = $derived(engine.getParameter<number>('sustain'));
  const level = $derived(engine.getParameter<number>('level'));
  const engaged = $derived(engine.getParameter<number>('engaged') > 0.5);

  /** How many dB it's holding the sound down by. Stepped off, it holds nothing. */
  const MOST = 30;
  const squeeze: Gauge = {
    ticks: [0, 5, 10, 15, 20, 25, 30].map((db) => ({ at: db / MOST, text: db % 10 ? undefined : String(db) })),
    read: () => (engaged ? Math.min(1.05, -engine.getReduction() / MOST) : 0),
  };
</script>

<Plate
  {manifest}
  {...mount}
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
    <div class="meter"><Needle gauge={squeeze} label="Squeeze" {powered} /></div>
    <div class="dials">
      <Dial value={sustain} min={0} max={1} label="Sustain" size={64} onChange={(v) => engine.setParameter('sustain', v)} />
      <Lamp lit={powered && engaged} label="Engaged" />
      <Dial value={level} min={0} max={1} label="Level" size={64} metal="steel" onChange={(v) => engine.setParameter('level', v)} />
    </div>
  </div>
  {#snippet tread()}
    <div class="boot">
      <Stomp on={engaged} label="Squeezer" size={90} onPress={() => engine.setParameter('engaged', engaged ? 0 : 1)} />
    </div>
  {/snippet}
</Plate>

<style>
  .face { display: flex; flex-direction: column; align-items: center; justify-content: space-between; height: 100%; padding: 0 0 4px; }
  .meter { width: 134px; }
  .dials { display: flex; align-items: center; justify-content: space-between; width: 100%; }
  .boot { display: grid; justify-items: center; }
</style>

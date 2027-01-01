<script lang="ts">
  import { Lamp, Needle, Plate, Stomp, Treadle, type Gauge, type MachineProps } from '$lib/ui/machine/index.js';
  import { positionToFreq, type WahEngine } from './engine.js';
  import { wahManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<WahEngine> = $props();

  let position = $state(engine.getParameter<number>('position'));
  let engaged = $state(engine.getParameter<number>('engaged') > 0.5);

  // Where the peak really is: the treadle, plus whatever is plugged into it
  const LOW = 200;
  const HIGH = 3200;
  const place = (hz: number) => Math.log(Math.max(LOW, hz) / LOW) / Math.log(HIGH / LOW);
  const peak: Gauge = {
    ticks: [200, 300, 400, 600, 800, 1200, 1600, 2400, 3200].map((hz) => ({ at: place(hz), text: [200, 400, 800, 1600, 3200].includes(hz) ? (hz < 1000 ? `${hz}` : `${hz / 1000}k`) : undefined })),
    read: () => Math.min(1.05, place(engine.getPeak())),
  };
</script>

<Plate
  {manifest}
  {...mount}
  paint="#37324a"
  print="#fdf1d2"
  shapes={[
    { points: '0,0 70,0 0,42', fill: '#433d5a' },
    { points: '0,63.5 0,55.5 100,53 100,61', fill: '#e07b3c' },
    { points: '0,66 0,63.5 100,61 100,63.5', fill: '#f09bbd' },
    { points: '0,66 100,63.5 100,100 0,100', fill: '#2a263b' },
  ]}
>
  <div class="face">
    <div class="top"><Needle gauge={peak} label="Peak" {powered} /><Lamp lit={powered && engaged} label="Engaged" /></div>
    <Treadle value={position} label="Treadle" reading="{Math.round(positionToFreq(position))} Hz" onChange={(v) => { position = v; engine.setParameter('position', v); }} />
  </div>
  {#snippet tread()}
    <div class="boot">
      <Stomp on={engaged} label="Wah" size={90} onPress={() => { engaged = !engaged; engine.setParameter('engaged', engaged ? 1 : 0); }} />
    </div>
  {/snippet}
</Plate>

<style>
  .face { display: flex; flex-direction: column; justify-content: space-between; height: 100%; margin: 0 -6px; }
  .top { display: flex; align-items: center; justify-content: space-between; padding: 0 18px 0 6px; }
  .top > :global(figure) { width: 138px; }
  .boot { display: grid; justify-items: center; }
</style>

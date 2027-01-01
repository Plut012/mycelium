<script lang="ts">
  import { MainSwitch, Needle, Plate, Treadle, type Gauge, type MachineProps } from '$lib/ui/machine/index.js';
  import { positionToFreq, type WahEngine } from './engine.js';
  import { wahManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<WahEngine> = $props();

  const position = $derived(engine.getParameter<number>('position'));
  const engaged = $derived(engine.getParameter<number>('engaged') > 0.5);

  // Where the peak really is: the plate, plus whatever is plugged into it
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
  maker="Says its own name"
  paint="#37324a"
  print="#fdf1d2"
  shapes={[
    { points: '0,0 70,0 0,42', fill: '#433d5a' },
    { points: '0,80 0,72 100,42 100,50', fill: '#e07b3c' },
    { points: '0,82.5 0,80 100,50 100,52.5', fill: '#f09bbd' },
    { points: '0,82.5 100,52.5 100,100 0,100', fill: '#2a263b' },
  ]}
>
  <div class="face">
    <div class="left">
      <Needle gauge={peak} label="Peak" {powered} />
      <Treadle value={position} label="Sweep" reading="{Math.round(positionToFreq(position))} Hz" onChange={(v) => engine.setParameter('position', v)} />
    </div>
    <MainSwitch on={engaged} label="Wah" {powered} onChange={(on) => engine.setParameter('engaged', on ? 1 : 0)} />
  </div>
</Plate>

<style>
  .face { display: flex; justify-content: space-between; height: 100%; }
  .left { display: flex; flex-direction: column; justify-content: space-between; width: 202px; padding-bottom: 10px; }
  .left > :global(figure) { width: 170px; margin: 0 auto; }
</style>

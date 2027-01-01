<script lang="ts">
  import { Dial, Lamp, Plate, Stomp, type MachineProps } from '$lib/ui/machine/index.js';
  import type { RustBucketEngine } from './engine.js';
  import { rustBucketManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<RustBucketEngine> = $props();

  let volume = $state(engine.getParameter<number>('volume'));

  // Three stages in the order the sound goes through them, each with its own switch
  const stages = $state([
    { id: 'boost', name: 'Boost', lamp: 'amber' as const, on: engine.getParameter<number>('boost') > 0.5 },
    { id: 'fuzz', name: 'Fuzz', lamp: 'red' as const, on: engine.getParameter<number>('fuzz') > 0.5 },
    { id: 'octave', name: 'Octave', lamp: 'green' as const, on: engine.getParameter<number>('octave') > 0.5 },
  ]);
</script>

<Plate
  {manifest}
  {...mount}
  paint="#9a431c"
  print="#fdf1d2"
  shapes={[
    { points: '0,0 34,0 0,30', fill: '#a84d22' },
    { points: '100,10 100,52 76,30', fill: '#a84d22' },
    { points: '14,6 86,6 73,51 27,51', fill: '#7b3212' },
    { points: '14,6 86,6 84.3,12 15.7,12', fill: '#5f250c' },
    { points: '0,68 42,62 100,70 100,100 0,100', fill: '#83370f' },
  ]}
>
  <div class="face">
    <Dial value={volume} min={0} max={1} label="Volume" size={102} onChange={(v) => { volume = v; engine.setParameter('volume', v); }} />
  </div>
  {#snippet tread()}
    <div class="boots">
      {#each stages as stage, i}
        {#if i}<i></i>{/if}
        <div>
          <Lamp lit={powered && stage.on} label={stage.name} colour={stage.lamp} />
          <Stomp on={stage.on} label={stage.name} size={70} onPress={() => { stage.on = !stage.on; engine.setParameter(stage.id, stage.on ? 1 : 0); }} />
          {stage.name}
        </div>
      {/each}
    </div>
  {/snippet}
</Plate>

<style>
  .face { display: grid; justify-items: center; height: 100%; }
  .boots { margin-bottom: 9px; display: flex; align-items: center; justify-content: space-between; padding: 0 2px; }
  .boots div { display: grid; justify-items: center; gap: 3px; font-size: 12.5px; font-weight: 600; line-height: 16px; letter-spacing: 0.1em; text-transform: uppercase; }
  /* an arrow from each stage to the next */
  .boots i { width: 20px; height: 12px; background: var(--print); clip-path: polygon(0 38%, 52% 38%, 52% 0, 100% 50%, 52% 100%, 52% 62%, 0 62%); }
</style>

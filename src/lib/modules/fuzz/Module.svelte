<script lang="ts">
  import { BatSwitch, Dial, KnifeSwitch, Lamp, Plate, type MachineProps } from '$lib/ui/machine/index.js';
  import type { FuzzEngine } from './engine.js';
  import { fuzzManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<FuzzEngine> = $props();

  const boost = $derived(engine.getParameter<number>('boost') > 0.5);
  const fuzz = $derived(engine.getParameter<number>('fuzz') > 0.5);
  const octave = $derived(engine.getParameter<number>('octave') > 0.5);
  const level = $derived(engine.getParameter<number>('level'));
  const throwing = (stage: string) => (on: boolean) => engine.setParameter(stage, on ? 1 : 0);
</script>

<!-- The sound goes from left to right: through the boost, the knife, and the octave -->
<Plate
  {manifest}
  {...mount}
  maker="Handle with glee"
  paint="#9a431c"
  print="#fdf1d2"
  shapes={[
    { points: '0,0 52,0 0,46', fill: '#a84d22' },
    { points: '0,64 20,50 12,72 34,58 26,82 50,64 44,90 68,70 64,94 88,74 84,96 100,84 100,100 0,100', fill: '#7b3212' },
  ]}
>
  <div class="face">
    <div class="stage boost"><Lamp lit={powered && boost} label="Boost" colour="amber" /><BatSwitch on={boost} label="Boost" onChange={throwing('boost')} /><span>Boost</span></div>
    <i class="on in"></i>
    <div class="knife">
      <Lamp lit={powered && fuzz} label="Fuzz" size={34} />
      <!-- (proposed) For a plain switch, make this a BatSwitch. -->
      <KnifeSwitch on={fuzz} label="Fuzz in circuit" onChange={throwing('fuzz')} />
    </div>
    <i class="on out"></i>
    <div class="stage octave"><Lamp lit={powered && octave} label="Octave" colour="green" /><BatSwitch on={octave} label="Octave" onChange={throwing('octave')} /><span>Octave</span></div>
    <div class="level"><Dial value={level} min={0} max={1} label="Level" size={58} onChange={(v) => engine.setParameter('level', v)} /></div>
  </div>
</Plate>

<style>
  .face { display: grid; grid-template-columns: 76px 1fr 120px 1fr 76px; grid-template-rows: 1fr auto; height: 100%; align-items: center; justify-items: center; }
  .face > :global(*) { grid-row: 1; }
  .knife { grid-row: 1 / 3; grid-column: 3; display: grid; justify-items: center; gap: 10px; --knife: 120px; }
  .stage { display: grid; justify-items: center; gap: 8px; font-size: 13px; font-weight: 600; line-height: 18px; letter-spacing: 0.12em; text-transform: uppercase; }
  .boost { grid-column: 1; }
  .octave { grid-column: 5; }
  .level { grid-row: 2; grid-column: 4 / 6; justify-self: end; margin-right: -6px; }
  /* an arrow from each stage to the next */
  .on { width: 15px; height: 12px; background: var(--print); clip-path: polygon(0 38%, 46% 38%, 46% 0, 100% 50%, 46% 100%, 46% 62%, 0 62%); }
  .in { grid-column: 2; }
  .out { grid-column: 4; }
</style>

<script lang="ts" module>
  import type { ModuleManifest } from '$lib/engine/Module.js';

  /** What tells one side of the Throne of Tone from the other. The controls are the same. */
  export interface Livery {
    manifest: ModuleManifest;
    paint: string;
    print: string;
    shapes: { points: string; fill: string }[];
    metal: 'brass' | 'steel';
    /** Knob sizes: volume and gain on top, tone and presence beneath. */
    sizes: [number, number];
  }
</script>

<script lang="ts">
  import { BatSwitch, Dial, Lamp, Plate, PushKeys, Stomp, type MachineProps } from '$lib/ui/machine/index.js';
  import type { DriveMode, GainLevel, ToTDriveEngine } from './engine.js';
  import { kingOfToneManifest } from './manifest.js';

  const KING: Livery = {
    manifest: kingOfToneManifest,
    paint: '#1c6b53',
    print: '#fdf1d2',
    shapes: [
      { points: '0,0 100,0 100,34', fill: '#237a60' },
      // a crown, all the way round
      { points: '0,64 0,54 12.5,59 25,53 37.5,59 50,53 62.5,59 75,53 87.5,59 100,54 100,64', fill: '#e2ab3f' },
      { points: '0,64 100,64 100,100 0,100', fill: '#175745' },
    ],
    metal: 'brass',
    sizes: [56, 56],
  };

  let { engine, powered, livery = KING, ...mount }: MachineProps<ToTDriveEngine> & { livery?: Livery } = $props();

  let volume = $state(engine.getParameter<number>('volume'));
  let gain = $state(engine.getParameter<number>('gain'));
  let tone = $state(engine.getParameter<number>('tone'));
  let presence = $state(engine.getParameter<number>('presence'));
  let mode = $state(engine.getParameter<DriveMode>('mode'));
  let gainLevel = $state(engine.getParameter<GainLevel>('gainLevel'));
  let engaged = $state(engine.getParameter<number>('engaged') > 0.5);

  const modes = [
    { id: 'boost', name: 'Boost' },
    { id: 'od', name: 'Drive' },
    { id: 'dist', name: 'Dist' },
  ];
</script>

<Plate
  manifest={livery.manifest}
  paint={livery.paint}
  print={livery.print}
  shapes={livery.shapes}
  {...mount}
>
  <div class="face">
    <Dial value={volume} min={0} max={1} label="Volume" size={livery.sizes[0]} metal={livery.metal} onChange={(v) => { volume = v; engine.setParameter('volume', v); }} />
    <Dial value={gain} min={0} max={1} label="Gain" size={livery.sizes[0]} metal={livery.metal} onChange={(v) => { gain = v; engine.setParameter('gain', v); }} />
    <div class="lamp"><Lamp lit={powered && engaged} label="Engaged" /></div>
    <Dial value={tone} min={0} max={1} label="Tone" size={livery.sizes[1]} metal={livery.metal} onChange={(v) => { tone = v; engine.setParameter('tone', v); }} />
    <Dial value={presence} min={0} max={1} label="Presence" size={livery.sizes[1]} metal={livery.metal} onChange={(v) => { presence = v; engine.setParameter('presence', v); }} />
  </div>
  {#snippet tread()}
    <div class="boot">
      <PushKeys options={modes} value={mode} label="How it clips" columns={1} onChange={(m) => { mode = m as DriveMode; engine.setParameter('mode', m); }} />
      <Stomp on={engaged} label={livery.manifest.name} size={82} onPress={() => { engaged = !engaged; engine.setParameter('engaged', engaged ? 1 : 0); }} />
      <div class="range">
        High
        <BatSwitch on={gainLevel === 'high'} label="High gain" onChange={(on) => { gainLevel = on ? 'high' : 'low'; engine.setParameter('gainLevel', gainLevel); }} />
        Low
      </div>
    </div>
  {/snippet}
</Plate>

<style>
  .face { position: relative; display: grid; grid-template-columns: 1fr 1fr; align-content: space-between; justify-items: center; align-items: end; height: 100%; }
  .lamp { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -62%); } /* in the middle of the four */
  .boot { display: grid; grid-template-columns: 66px 1fr 54px; align-items: center; justify-items: center; }
  .boot > :global(.keys) { --key: 26px; width: 100%; }
  .range { display: grid; justify-items: center; font-size: 11px; font-weight: 600; line-height: 13px; letter-spacing: 0.1em; text-transform: uppercase; }
  .range > :global(.switch) { width: 46px; }
</style>

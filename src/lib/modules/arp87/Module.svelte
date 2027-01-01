<script lang="ts">
  import { BatSwitch, Dial, Lamp, Lever, Plate, PushKeys, Readout, Stomp, type MachineProps } from '$lib/ui/machine/index.js';
  import { RATIO_LABELS, type Arp87Engine, type DelayProgram } from './engine.js';
  import { arp87Manifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<Arp87Engine> = $props();

  let level = $state(engine.getParameter<number>('level'));
  let dampen = $state(engine.getParameter<number>('dampen'));
  let repeats = $state(engine.getParameter<number>('repeats'));
  let ratio = $state(engine.getParameter<number>('ratio'));
  let x = $state(engine.getParameter<number>('x'));
  let program = $state(engine.getParameter<DelayProgram>('program'));
  let interval = $state(engine.getParameter<number>('interval'));
  let trails = $state(engine.getParameter<number>('trails') > 0.5);
  let engaged = $state(engine.getParameter<number>('engaged') > 0.5);
  let runaway = $state(engine.isOscillating());

  const programs = [
    { id: 'digital', name: 'Digital' },
    { id: 'analog', name: 'Analog' },
    { id: 'lofi', name: 'Lo-fi' },
    { id: 'slap', name: 'Slap' },
  ];

  const delay = $derived((void ratio, void program, void interval, Math.round(engine.getDelayMs())));

  function tap() {
    engine.tap();
    interval = engine.getParameter<number>('interval');
  }
  function run(on: boolean) {
    runaway = on;
    engine.setOscillate(on);
  }
  $effect(() => () => engine.setOscillate(false)); // never left running with nobody at the lever
</script>

<Plate
  {manifest}
  {...mount}
  paint="#4a3a82"
  print="#fdf1d2"
  shapes={[
    { points: '0,0 100,0 100,26 0,26', fill: '#57468f' },
    { points: '0,53.4 100,53.4 100,57 0,57', fill: '#f0836a' },
    { points: '0,58.4 100,58.4 100,61 0,61', fill: '#e07b9f' },
    { points: '0,62.3 100,62.3 100,64 0,64', fill: '#b35f9c' },
    { points: '0,65.1 100,65.1 100,100 0,100', fill: '#3a2d69' },
  ]}
>
  <div class="face">
    <div class="left">
      <div class="dials">
        <Dial value={level} min={0} max={1} label="Level" size={54} onChange={(v) => { level = v; engine.setParameter('level', v); }} />
        <Dial value={repeats} min={0} max={1} label="Repeats" size={54} onChange={(v) => { repeats = v; engine.setParameter('repeats', v); }} />
        <Dial value={dampen} min={0} max={1} label="Dampen" size={54} onChange={(v) => { dampen = v; engine.setParameter('dampen', v); }} />
        <Dial value={x} min={0} max={1} label="X" size={54} metal="steel" onChange={(v) => { x = v; engine.setParameter('x', v); }} />
      </div>
      <div class="time">
        <PushKeys options={programs} value={program} label="Program" onChange={(p) => { program = p as DelayProgram; engine.setParameter('program', p); }} />
        <Dial value={ratio} min={0} max={4} step={1} label="Ratio" format={(v) => RATIO_LABELS[v]} size={56} onChange={(v) => { ratio = v; engine.setParameter('ratio', v); }} />
        <Readout {powered} label="Delay time">{delay} ms</Readout>
      </div>
    </div>
    <div class="lever"><Lever springs on={runaway} label="Runaway: hold for endless repeats" off="Steady" held="Runaway" onChange={run} /></div>
  </div>
  {#snippet tread()}
    <div class="boots">
      <div class="boot"><Lamp lit={powered && engaged} label="Engaged" /><Stomp on={engaged} label="ARP-87" size={78} onPress={() => { engaged = !engaged; engine.setParameter('engaged', engaged ? 1 : 0); }} /><span>Delay</span></div>
      <div class="boot">
        <!-- Blinks at the tempo of the echoes -->
        {#key delay}<span class="beat" class:beating={powered && engaged} style:--beat="{delay}ms"><Lamp lit={powered && engaged} label="Tempo" colour="amber" /></span>{/key}
        <Stomp label="Tap tempo" title="Step twice in time" size={78} onPress={tap} /><span>Tap</span>
      </div>
      <div class="trails"><Lamp lit={powered && trails} label="Trails" colour="green" /><BatSwitch on={trails} label="Trails: echoes ring on when stepped off" onChange={(on) => { trails = on; engine.setParameter('trails', on ? 1 : 0); }} /><span>Trails</span></div>
    </div>
  {/snippet}
</Plate>

<style>
  .face { display: flex; justify-content: space-between; height: 100%; }
  .left { display: flex; flex-direction: column; justify-content: space-between; width: 346px; }
  .dials, .time { display: flex; align-items: center; justify-content: space-between; }
  .time > :global(.keys) { width: 136px; }
  .time > :global(output) { width: 84px; }
  .lever { --lever: 84px; margin-right: -4px; }
  .boots { display: flex; align-items: center; justify-content: space-between; padding: 0 2px; font-size: 12.5px; font-weight: 600; line-height: 16px; letter-spacing: 0.1em; text-transform: uppercase; }
  .boots > div { display: grid; grid-template-columns: auto auto; align-items: center; justify-items: center; gap: 2px 9px; }
  .boot span:last-child { grid-column: 2; }
  .trails > :global(.switch) { width: 44px; }
  .beat { display: block; border-radius: 50%; }
  .beating :global(.lamp) { animation: beat var(--beat) linear infinite; }
  @keyframes beat { 0%, 22% { filter: none; } 34%, 100% { filter: brightness(0.36) saturate(1.3); } }
  @media (prefers-reduced-motion: reduce) { .beating :global(.lamp) { animation: none; } }
</style>

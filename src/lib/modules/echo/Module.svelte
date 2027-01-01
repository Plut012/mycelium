<script lang="ts">
  import { BatSwitch, Dial, GuardedSwitch, LampButton, MainSwitch, Plate, Selector, type MachineProps } from '$lib/ui/machine/index.js';
  import type { Beat, EchoEngine } from './engine.js';
  import { echoManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<EchoEngine> = $props();

  const time = $derived(engine.getParameter<number>('time'));
  const beat = $derived(engine.getParameter<Beat>('beat'));
  const voice = $derived(engine.getParameter<string>('voice'));
  const repeats = $derived(engine.getParameter<number>('repeats'));
  const tone = $derived(engine.getParameter<number>('tone'));
  const wobble = $derived(engine.getParameter<number>('wobble'));
  const dry = $derived(engine.getParameter<number>('dry'));
  const wet = $derived(engine.getParameter<number>('wet'));
  const trails = $derived(engine.getParameter<number>('trails') > 0.5);
  const engaged = $derived(engine.getParameter<number>('engaged') > 0.5);
  let runaway = $state(engine.isRunaway());

  const beats: { id: Beat; name: string; says: string }[] = [
    { id: '1/4', name: '1/4', says: 'Quarter notes' },
    { id: '1/8d', name: '1/8.', says: 'Dotted eighths' },
    { id: '1/8', name: '1/8', says: 'Eighths' },
    { id: '1/16d', name: '1/16.', says: 'Dotted sixteenths' },
    { id: '1/16', name: '1/16', says: 'Sixteenths' },
  ];
  const voices = [{ id: 'clean', name: 'Clean' }, { id: 'warm', name: 'Warm' }, { id: 'radio', name: 'Radio' }];

  const delay = $derived((void time, void beat, Math.round(engine.getDelay() * 1000)));

  function run(on: boolean) {
    runaway = on;
    engine.setRunaway(on);
  }
</script>

<!-- Each stripe is a fainter repeat of the one before -->
<Plate
  {manifest}
  {...mount}
  stacked
  maker="Say that again"
  paint="#4a3a82"
  print="#fdf1d2"
  shapes={[
    { points: '0,0 100,0 100,100 0,100', fill: '#45367b' },
    { points: '0,0 22,0 0,62', fill: '#5d4b9a' },
    { points: '29,0 44,0 0,100 0,82', fill: '#56458f' },
    { points: '50,0 60,0 17,100 7,100', fill: '#4f3f87' },
    { points: '65,0 71,0 28,100 22,100', fill: '#4a3b81' },
  ]}
>
  {#snippet foot()}
    <div class="trails"><BatSwitch on={trails} label="Trails: echoes ring on when it's out of circuit" onChange={(on) => engine.setParameter('trails', on ? 1 : 0)} />Trails</div>
  {/snippet}
  <div class="face">
    <div class="left">
      <div class="row">
        <Dial value={time} min={0} max={2} label="Time" unit=" s" size={88} onChange={(v) => engine.setParameter('time', v)} />
        <Selector options={beats} value={beat} label="Beat" size={66} onChange={(v) => engine.setParameter('beat', v)} />
        <Selector options={voices} value={voice} label="Voice" size={66} onChange={(v) => engine.setParameter('voice', v)} />
      </div>
      <div class="row">
        <Dial value={repeats} min={0} max={1} label="Repeats" size={45} onChange={(v) => engine.setParameter('repeats', v)} />
        <Dial value={tone} min={0} max={1} label="Tone" size={45} onChange={(v) => engine.setParameter('tone', v)} />
        <!-- A radio doesn't wobble: there it's how wide a band gets through -->
        <Dial value={wobble} min={0} max={1} label={voice === 'radio' ? 'Band' : 'Wobble'} size={45} onChange={(v) => engine.setParameter('wobble', v)} />
        <Dial value={dry} min={0} max={1} label="Dry" size={45} metal="steel" onChange={(v) => engine.setParameter('dry', v)} />
        <Dial value={wet} min={0} max={1} label="Wet" size={45} metal="steel" onChange={(v) => engine.setParameter('wet', v)} />
        <div class="guard">
          <!-- (proposed) For a plain switch, make this a BatSwitch. -->
          <GuardedSwitch on={runaway} label="Runaway: echoes that never stop" onChange={run} />
          Runaway
        </div>
      </div>
    </div>
    <div class="right">
      <MainSwitch on={engaged} label="Echo" {powered} onChange={(on) => engine.setParameter('engaged', on ? 1 : 0)} />
      <LampButton label="Tap" title="Press twice in time" lit={powered && engaged} beat={delay} onPress={() => engine.tap()} />
    </div>
  </div>
</Plate>

<style>
  .face { display: grid; grid-template-columns: minmax(0, 1fr) 92px; gap: 12px; height: 100%; padding-bottom: 6px; }
  .left { display: flex; flex-direction: column; justify-content: space-between; margin-left: -10px; min-height: 0; }
  .row { display: flex; align-items: flex-end; justify-content: space-between; }
  .right { display: flex; flex-direction: column; align-items: center; justify-content: space-between; --main: 88px; --button: 62px; }
  .guard { display: grid; justify-items: center; font-size: 12.5px; font-weight: 600; line-height: 18px; letter-spacing: 0.06em; text-transform: uppercase; --guard: 82px; }
  .trails { display: flex; align-items: center; gap: 10px; font-size: 12.5px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; }
  .trails > :global(.switch) { width: 36px; }
</style>

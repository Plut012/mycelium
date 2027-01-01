<script lang="ts">
  import { BatSwitch, Dial, Lamp, Plate, PushKeys, Stomp, type MachineProps } from '$lib/ui/machine/index.js';
  import type { HammertoneEngine } from './engine.js';
  import { hammertoneManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<HammertoneEngine> = $props();

  let time = $state(engine.getParameter<number>('time'));
  let damp = $state(engine.getParameter<number>('damp'));
  let level = $state(engine.getParameter<number>('level'));
  let type = $state(engine.getParameter<string>('type'));
  let tone = $state(engine.getParameter<number>('tone') > 0.5);
  let engaged = $state(engine.getParameter<number>('engaged') > 0.5);

  const types = [
    { id: 'hall', name: 'Hall' },
    { id: 'room', name: 'Room' },
    { id: 'plate', name: 'Plate' },
  ];

  // Sheet metal beaten flat by hand: every blow left a facet, and no two are the same
  const facets = Array.from({ length: 60 }, (_, i) => {
    const row = Math.floor(i / 6);
    const wobble = (n: number) => Math.sin(i * 12.9898 + n * 78.233) * 2.6;
    const x = (i % 6) * 20 - (row % 2) * 10;
    const y = row * 11;
    const at = [[2, 2], [10, -3], [18, 2], [18, 9], [10, 14], [2, 9]];
    return { points: at.map(([dx, dy], n) => `${(x + dx + wobble(n)).toFixed(1)},${(y + dy + wobble(n + 9) * 0.6).toFixed(1)}`).join(' '), fill: ['#b3c6ba', '#9db3a7', '#abc0b3'][(i * 7 + row) % 3] };
  });
</script>

<Plate {manifest} {...mount} paint="#8fa79a" print="#17142b" shapes={facets}>
  <div class="face">
    <Dial value={time} min={0} max={1} label="Time" size={62} onChange={(v) => { time = v; engine.setParameter('time', v); }} />
    <Dial value={level} min={0} max={1} label="Level" size={62} metal="steel" onChange={(v) => { level = v; engine.setParameter('level', v); }} />
    <div class="lamp"><Lamp lit={powered && engaged} label="Engaged" /></div>
    <PushKeys options={types} value={type} label="Kind of space" columns={1} onChange={(t) => { type = t; engine.setParameter('type', t); }} />
    <Dial value={damp} min={0} max={1} label="Damp" size={48} onChange={(v) => { damp = v; engine.setParameter('damp', v); }} />
  </div>
  {#snippet tread()}
    <div class="boot">
      <div class="tone">
        Dark
        <BatSwitch on={tone} label="Dark tone" onChange={(on) => { tone = on; engine.setParameter('tone', on ? 1 : 0); }} />
        Open
      </div>
      <Stomp on={engaged} label="Hammertone" size={86} onPress={() => { engaged = !engaged; engine.setParameter('engaged', engaged ? 1 : 0); }} />
    </div>
  {/snippet}
</Plate>

<style>
  .face { position: relative; display: grid; grid-template-columns: 1fr 1fr; align-content: space-between; justify-items: center; align-items: center; height: 100%; }
  .lamp { position: absolute; top: 30px; left: 50%; transform: translateX(-50%); }
  .face > :global(.keys) { --key: 25px; width: 82px; }
  .boot { display: grid; grid-template-columns: 54px 1fr 54px; align-items: center; justify-items: center; }
  .tone { display: grid; justify-items: center; font-size: 11px; font-weight: 600; line-height: 13px; letter-spacing: 0.1em; text-transform: uppercase; }
  .tone > :global(.switch) { width: 46px; }
</style>

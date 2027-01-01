<script lang="ts">
  import { Dial, MainSwitch, Plate, Selector, type MachineProps } from '$lib/ui/machine/index.js';
  import type { OverdriveEngine } from './engine.js';
  import { overdriveManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<OverdriveEngine> = $props();

  const voice = $derived(engine.getParameter<string>('voice'));
  const clip = $derived(engine.getParameter<string>('clip'));
  const gain = $derived(engine.getParameter<number>('gain'));
  const tone = $derived(engine.getParameter<number>('tone'));
  const presence = $derived(engine.getParameter<number>('presence'));
  const level = $derived(engine.getParameter<number>('level'));
  const engaged = $derived(engine.getParameter<number>('engaged') > 0.5);

  const voices = [{ id: 'open', name: 'Open' }, { id: 'warm', name: 'Warm' }];
  const clips = [{ id: 'soft', name: 'Soft' }, { id: 'medium', name: 'Medium' }, { id: 'hard', name: 'Hard' }];
</script>

<!-- A wave pushed up against its limits, and cut flat -->
<Plate
  {manifest}
  {...mount}
  stacked
  maker="Push here"
  paint="#1c6b53"
  print="#fdf1d2"
  shapes={[
    { points: '0,0 100,0 100,30 0,52', fill: '#237a60' },
    { points: '0,100 0,84 12,60 30,60 44,88 62,88 76,60 94,60 100,70 100,100', fill: '#155240' },
  ]}
>
  <div class="face">
    <div class="left">
      <div class="row">
        <Selector options={voices} value={voice} label="Voice" size={74} onChange={(v) => engine.setParameter('voice', v)} />
        <Selector options={clips} value={clip} label="Clip" size={74} onChange={(v) => engine.setParameter('clip', v)} />
      </div>
      <div class="row">
        <Dial value={gain} min={0} max={1} label="Gain" size={72} onChange={(v) => engine.setParameter('gain', v)} />
        <Dial value={tone} min={0} max={1} label="Tone" size={50} onChange={(v) => engine.setParameter('tone', v)} />
        <Dial value={presence} min={0} max={1} label="Presence" size={50} onChange={(v) => engine.setParameter('presence', v)} />
      </div>
    </div>
    <div class="right">
      <MainSwitch on={engaged} label="Overdrive" {powered} onChange={(on) => engine.setParameter('engaged', on ? 1 : 0)} />
      <Dial value={level} min={0} max={1} label="Level" size={50} metal="steel" onChange={(v) => engine.setParameter('level', v)} />
    </div>
  </div>
</Plate>

<style>
  .face { display: flex; justify-content: space-between; height: 100%; }
  .left { display: flex; flex-direction: column; justify-content: space-between; width: 264px; margin-left: -6px; }
  .row { display: flex; align-items: flex-end; justify-content: space-between; }
  .right { display: flex; flex-direction: column; align-items: center; justify-content: space-between; --main: 92px; }
</style>

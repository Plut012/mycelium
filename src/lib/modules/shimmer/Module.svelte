<script lang="ts">
  import { BatSwitch, Dial, Lamp, Needle, Plate, type MachineProps } from '$lib/ui/machine/index.js';
  import type { ShimmerEngine } from './engine.js';
  import { shimmerManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<ShimmerEngine> = $props();

  const decay = $derived(engine.getParameter<number>('decay'));
  const mix = $derived(engine.getParameter<number>('mix'));
  const damping = $derived(engine.getParameter<number>('damping'));
  const octave = $derived(engine.getParameter<number>('octave') > 0.5);
  const amount = $derived(engine.getParameter<number>('octave_amount'));
</script>

<Plate
  {manifest}
  {...mount}
  maker="Room & sky"
  paint="#e9a92b"
  print="#17142b"
  shapes={[
    { points: '50,42 0,20 0,0 22,0', fill: '#f3c862' },
    { points: '50,42 78,0 100,0 100,20', fill: '#f3c862' },
    { points: '50,42 100,44 100,74', fill: '#e37a3a' },
    { points: '50,42 0,74 0,44', fill: '#e37a3a' },
    { points: '50,42 100,74 100,100 74,100', fill: '#f0b743' },
    { points: '50,42 26,100 0,100 0,74', fill: '#f0b743' },
    { points: '50,42 74,100 26,100', fill: '#e37a3a' },
  ]}
>
  <div class="face">
    <div class="meter"><Needle analyser={engine.getAnalyserNode()} label="Level out" {powered} /></div>
    <div class="octave">
      <div class="switch">
        <Lamp lit={powered && octave} label="Octave up" colour="green" />
        <BatSwitch on={octave} label="Octave up" onChange={(on) => engine.setParameter('octave', on ? 1 : 0)} />
      </div>
      <span>Octave up</span>
      <Dial value={amount} min={0} max={1} label="Amount" size={62} metal="steel" onChange={(v) => engine.setParameter('octave_amount', v)} />
    </div>
    <div class="dials">
      <Dial value={decay} min={1} max={20} label="Decay" unit=" s" size={92} onChange={(v) => engine.setParameter('decay', v)} />
      <Dial value={mix} min={0} max={1} label="Mix" size={70} onChange={(v) => engine.setParameter('mix', v)} />
      <Dial value={damping} min={0} max={1} label="Damp" size={70} onChange={(v) => engine.setParameter('damping', v)} />
    </div>
  </div>
</Plate>

<style>
  .face { display: grid; grid-template-columns: 1fr 118px; gap: 0 18px; align-content: space-between; height: 100%; padding: 4px 0 8px; }
  .octave { display: grid; justify-items: center; font-size: 13px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; }
  .octave > span { margin-bottom: 16px; }
  .switch { display: flex; align-items: center; gap: 12px; }
  .dials { grid-column: 1 / -1; display: flex; align-items: flex-end; justify-content: space-between; }
</style>

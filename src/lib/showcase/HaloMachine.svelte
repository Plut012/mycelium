<script lang="ts">
  import type { HaloEngine } from '$lib/modules/halo/engine.js';
  import { BatSwitch, Dial, Jack, Lamp, Needle, Plate } from '$lib/ui/machine/index.js';

  type Props = { engine: HaloEngine; powered: boolean; in_?: HTMLElement };
  let { engine, powered, in_ = $bindable() }: Props = $props();

  let decay = $state(engine.getParameter<number>('decay'));
  let mix = $state(engine.getParameter<number>('mix'));
  let damping = $state(engine.getParameter<number>('damping'));
  let shimmer = $state(engine.getParameter<number>('shimmer') > 0.5);
  let amount = $state(engine.getParameter<number>('shimmer_amount'));

  const set = (id: string, v: number) => engine.setParameter(id, v);
</script>

<Plate
  name="Halo"
  maker="Room & sky"
  paint="#e9a92b"
  print="#2a1424"
  shapes={[
    { points: '50,42 0,20 0,0 22,0', fill: '#f3c862' },
    { points: '50,42 78,0 100,0 100,20', fill: '#f3c862' },
    { points: '50,42 100,44 100,74', fill: '#dd6b2b' },
    { points: '50,42 0,74 0,44', fill: '#dd6b2b' },
    { points: '50,42 100,74 100,100 74,100', fill: '#f0b743' },
    { points: '50,42 26,100 0,100 0,74', fill: '#f0b743' },
    { points: '50,42 74,100 26,100', fill: '#dd6b2b' },
  ]}
>
  {#snippet lead()}<Jack label="In" plugged bind:el={in_} />{/snippet}
  <div class="top">
    <div class="meter"><Needle analyser={engine.getAnalyserNode()} label="Level out" {powered} /></div>
    <div class="shimmer">
      <Lamp lit={powered && shimmer} label="Shimmer" colour="green" />
      <BatSwitch on={shimmer} label="Shimmer" onChange={(on) => { shimmer = on; set('shimmer', on ? 1 : 0); }} />
      <span>Shimmer</span>
    </div>
  </div>
  <div class="dials">
    <Dial value={decay} min={1} max={20} label="Decay" unit=" s" onChange={(v) => { decay = v; set('decay', v); }} size={74} />
    <Dial value={mix} min={0} max={1} label="Mix" onChange={(v) => { mix = v; set('mix', v); }} size={56} />
    <Dial value={damping} min={0} max={1} label="Damp" onChange={(v) => { damping = v; set('damping', v); }} size={56} />
  </div>
  <div class="foot">
    <Dial value={amount} min={0} max={1} label="Sparkle" onChange={(v) => { amount = v; set('shimmer_amount', v); }} size={50} metal="steel" />
    <Jack label="Out" />
  </div>
</Plate>

<style>
  .top { display: flex; align-items: center; gap: 16px; margin-top: 10px; }
  .meter { flex: 1; min-width: 0; }
  .shimmer { display: grid; justify-items: center; gap: 4px; font-size: 11px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; }
  .dials { display: flex; align-items: flex-end; justify-content: space-between; margin-top: 16px; }
  .foot { display: flex; align-items: flex-end; justify-content: space-between; margin-top: 4px; padding: 0 8px 0 18px; }
</style>

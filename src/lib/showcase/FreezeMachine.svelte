<script lang="ts">
  import type { FreezeEngine } from '$lib/modules/freeze/engine.js';
  import { Dial, Jack, Lamp, Lever, Needle, Plate } from '$lib/ui/machine/index.js';

  type Props = { engine: FreezeEngine; powered: boolean; out?: HTMLElement; in_?: HTMLElement };
  let { engine, powered, out = $bindable(), in_ = $bindable() }: Props = $props();

  let frozen = $state(engine.getParameter<number>('freeze') > 0.5);
  let bed = $state(engine.getParameter<number>('bed_level'));

  function hold(on: boolean) {
    frozen = on;
    engine.setParameter('freeze', on ? 1 : 0);
  }
  function setBed(v: number) {
    bed = v;
    engine.setParameter('bed_level', v);
  }
</script>

<Plate
  name="Freeze"
  maker="Time holder"
  paint="#36a898"
  print="#17142b"
  shapes={[
    { points: '0,58 100,20 100,0 62,0 0,24', fill: '#5cc4ae' },
    { points: '0,100 0,70 100,32 100,56 38,100', fill: '#f09bbd' },
    { points: '38,100 100,56 100,100', fill: '#f7e0b0' },
  ]}
>
  {#snippet lead()}<Jack label="In" bind:el={in_} />{/snippet}
  <div class="face">
    <div class="left">
      <Needle analyser={engine.getAnalyserNode()} label="Level out" {powered} />
      <div class="low">
        <Dial value={bed} min={0} max={1} label="Held" onChange={setBed} size={74} metal="steel" />
        <Lamp lit={powered && frozen} label="Holding" />
      </div>
    </div>
    <Lever on={frozen} label="Freeze" off="Free" held="Hold" onChange={hold} />
  </div>
  <div class="out"><Jack label="Out" plugged bind:el={out} /></div>
</Plate>

<style>
  .face { display: flex; gap: 20px; align-items: center; margin-top: 10px; }
  .left { flex: 1; min-width: 0; }
  .low { display: flex; align-items: center; justify-content: space-between; margin: 18px 14px 0 0; }
  .out { display: flex; justify-content: flex-end; margin-top: 10px; padding: 0 8px; }
</style>

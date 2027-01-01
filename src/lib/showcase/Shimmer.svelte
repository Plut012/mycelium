<script lang="ts">
  import { onMount } from 'svelte';
  import { modules, openRack, rackOf, switchMains } from '$lib/store/rack.svelte.js';
  import type { DuetEngine } from '$lib/modules/duet/engine.js';
  import type { Span } from '$lib/rack/cable.js';
  import PatchCable from '$lib/ui/PatchCable.svelte';
  import Mains from './Mains.svelte';
  import Stand from './Stand.svelte';

  // A real patch: the two machines you see, and an Output that only listens
  openRack(rackOf({
    id: 'shimmer', name: 'Shimmer', description: '',
    modules: [
      { type: 'duet', params: { root: 2, octave: 3, level: 0.8 } },
      { type: 'shimmer', params: { decay: 8, mix: 0.55, damping: 0.3, octave: 0, octave_amount: 0.6 } },
      { type: 'output', params: { volume: 0.8 } },
    ],
    connections: [
      { from: { key: 'duet', port: 'audio_out' }, to: { key: 'shimmer', port: 'audio_in' } },
      { from: { key: 'shimmer', port: 'audio_out' }, to: { key: 'output', port: 'audio_in' } },
    ],
  }));
  void switchMains(false); // it waits for someone to switch it on
  const duet = modules.value.find((m) => m.type === 'duet')!;
  const shimmer = modules.value.find((m) => m.type === 'shimmer')!;

  const CABLE = 'var(--cable-0)';

  let stage: HTMLElement;
  let cable = $state.raw<Span | null>(null);
  function hang() {
    const from = stage.getBoundingClientRect();
    const centre = (port: string) => {
      const r = stage.querySelector(`[data-port-id=${port}]`)!.getBoundingClientRect();
      return { x: r.left + r.width / 2 - from.left, y: r.top + r.height / 2 - from.top };
    };
    cable = { from: centre('audio_out'), to: centre('audio_in') }; // the first of each is the one that's plugged
  }

  onMount(() => {
    const watch = new ResizeObserver(hang);
    watch.observe(stage);
    document.fonts.ready.then(hang);
    return () => { watch.disconnect(); (duet.engine as DuetEngine).releaseAll(); };
  });
</script>

<div class="stage" bind:this={stage}>
  <Mains />
  <div class="machines">
    <Stand instance={duet} plugs={new Map([['audio_out', CABLE]])} />
    <Stand instance={shimmer} plugs={new Map([['audio_in', CABLE]])} />
  </div>
  {#if cable}<PatchCable {...cable} colour={CABLE} />{/if}
</div>

<style>
  .stage { position: relative; display: grid; gap: 26px; justify-items: center; }
  .machines { display: flex; flex-wrap: wrap; gap: 40px; justify-content: center; align-items: flex-start; }
</style>

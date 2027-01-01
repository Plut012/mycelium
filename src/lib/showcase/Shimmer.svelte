<script lang="ts">
  import { onMount } from 'svelte';
  import { audioState, loadStarter, modules, switchMains } from '$lib/store/rack.svelte.js';
  import type { DuetEngine } from '$lib/modules/duet/engine.js';
  import DuetModule from '$lib/modules/duet/Module.svelte';
  import type { HaloEngine } from '$lib/modules/halo/engine.js';
  import HaloModule from '$lib/modules/halo/Module.svelte';
  import type { Span } from '$lib/rack/cable.js';
  import { CELL } from '$lib/rack/grid.js';
  import { BatSwitch, Lamp } from '$lib/ui/machine/index.js';
  import PatchCable from '$lib/ui/PatchCable.svelte';

  // A real patch: the two machines you see, and an Output that only listens
  loadStarter({
    id: 'shimmer', name: 'Shimmer', description: '',
    modules: [
      { type: 'duet', params: { root: 2, octave: 3, level: 0.8 } },
      { type: 'halo', params: { decay: 8, mix: 0.55, damping: 0.3, shimmer: 0, shimmer_amount: 0.6 } },
      { type: 'output', params: { volume: 0.8 } },
    ],
    connections: [
      { from: { key: 'duet', port: 'audio_out' }, to: { key: 'halo', port: 'audio_in' } },
      { from: { key: 'halo', port: 'audio_out' }, to: { key: 'output', port: 'audio_in' } },
    ],
  });
  void switchMains(false); // it waits for someone to switch it on
  const duet = modules.value.find((m) => m.type === 'duet')!;
  const halo = modules.value.find((m) => m.type === 'halo')!;
  const on = $derived(audioState.value === 'running');

  const CABLE = 'var(--cable-0)';
  const mounted = (moduleId: string, port: string) => ({
    moduleId, powered: on, wake: () => void switchMains(true), plugs: new Map([[port, CABLE]]), onPortConnect: () => {},
  });

  // A machine too wide for the screen is drawn smaller
  let width = $state(innerWidth);
  const frame = ({ size }: typeof duet) => {
    const scale = Math.min(1, (width - 36) / (size.w * CELL));
    return `width:${size.w * CELL}px;height:${size.h * CELL}px;zoom:${scale};--rack-zoom:${scale}`;
  };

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

<svelte:window bind:innerWidth={width} />

<div class="stage" bind:this={stage}>
  <div class="mains">
    <Lamp lit={on} label="Mains" colour="amber" />
    <BatSwitch {on} label="Mains" onChange={switchMains} />
    <span>Mains</span>
  </div>
  <div class="machines">
    <div class="machine" style={frame(duet)}><DuetModule engine={duet.engine as DuetEngine} {...mounted(duet.id, 'audio_out')} /></div>
    <div class="machine" style={frame(halo)}><HaloModule engine={halo.engine as HaloEngine} {...mounted(halo.id, 'audio_in')} /></div>
  </div>
  {#if cable}<PatchCable x1={cable.from.x} y1={cable.from.y} x2={cable.to.x} y2={cable.to.y} colour={CABLE} />{/if}
</div>

<style>
  .stage { position: relative; display: grid; gap: 26px; justify-items: center; }
  .machines { display: flex; flex-wrap: wrap; gap: 40px; justify-content: center; align-items: flex-start; }
  .machine { flex: none; border-radius: 16px; box-shadow: 14px 18px 0 -2px rgb(var(--board-shadow) / 0.5); }
  .mains {
    display: flex; align-items: center; gap: 12px;
    padding: 6px 20px 6px 16px; border-radius: 12px; background: var(--ink); color: var(--paper); font-weight: 600;
  }
  .mains > :global(.switch) { width: 40px; }
</style>

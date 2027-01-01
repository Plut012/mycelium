<script lang="ts">
  import type { ModuleInstance } from '$lib/engine/Rack.js';
  import { moduleRegistry } from '$lib/modules/registry.js';
  import { CELL } from '$lib/rack/grid.js';
  import { audioState, switchMains } from '$lib/store/rack.svelte.js';

  // One machine on show, working. Wider than the screen, and it's drawn smaller.
  type Props = { instance: ModuleInstance; plugs?: ReadonlyMap<string, string> };
  let { instance, plugs = new Map() }: Props = $props();

  const Front = $derived(moduleRegistry.get(instance.type)!.component);
  let width = $state(innerWidth);
  const scale = $derived(Math.min(1, (width - 36) / (instance.size.w * CELL)));
</script>

<svelte:window bind:innerWidth={width} />

<div
  class="stand"
  style:width="{instance.size.w * CELL}px"
  style:height="{instance.size.h * CELL}px"
  style:zoom={scale}
  style:--rack-zoom={scale}
>
  <Front
    engine={instance.engine}
    moduleId={instance.id}
    powered={audioState.value === 'running'}
    wake={() => void switchMains(true)}
    {plugs}
    onPortConnect={() => {}}
  />
</div>

<style>
  .stand { flex: none; border-radius: 16px; box-shadow: 14px 18px 0 -2px rgb(var(--board-shadow) / 0.5); }
</style>

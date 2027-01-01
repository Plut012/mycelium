<script lang="ts">
  import { drawers } from '$lib/rack/drawers.svelte.js';
  import { CELL } from '$lib/rack/grid.js';
  import { moving } from '$lib/rack/moving.svelte.js';
  import { patching } from '$lib/rack/patching.svelte.js';
  import { GLIDE, view } from '$lib/rack/view.svelte.js';
  import { modules } from '$lib/store/rack.svelte.js';
  import CableLayer from './CableLayer.svelte';
  import Canvas from './Canvas.svelte';
  import RackModule from './RackModule.svelte';
  import StarterPicker from './StarterPicker.svelte';
  import { wallGestures } from './gestures.js';

  let canvas: HTMLElement | undefined = $state();

  const hole = $derived(CELL * view.zoom);
</script>

<!--
  The wall stays put, and its holes move with the view, so the board goes on for
  ever. Everything on the canvas zooms and pans together.
-->
<div
  class="wall"
  class:gliding={view.gliding}
  class:on-cable={patching.under}
  class:carrying={patching.held || moving.current}
  style:--glide="{GLIDE}ms"
  style:--hole="{hole}px"
  style:background-position="{view.x - hole / 2}px {view.y - hole / 2}px"
  use:wallGestures
>
  <Canvas bind:element={canvas}>
    <!-- The pegs it would land on -->
    {#if moving.current && !moving.current.away}
      {@const { at, size } = moving.current}
      <div
        class="landing"
        style:left="{at.x * CELL}px"
        style:top="{at.y * CELL}px"
        style:width="{size.w * CELL}px"
        style:height="{size.h * CELL}px"
      ><i></i><i></i><i></i><i></i></div>
    {/if}

    {#each modules.value as instance (instance.id)}
      <RackModule {instance} />
    {/each}

    <CableLayer {canvas} />
  </Canvas>

  {#if modules.value.length === 0 && !moving.current && !drawers.open}
    <StarterPicker />
  {/if}
</div>

<style>
  .wall {
    flex: 1;
    position: relative;
    overflow: hidden;
    touch-action: none;
    background: radial-gradient(
      circle,
      var(--board-hole) 0 7%, var(--board-rim) 7.8% 9.8%, transparent 10.6%
    ) 0 0 / var(--hole) var(--hole) var(--board);
  }
  .gliding { transition: background-size var(--glide) ease-in-out, background-position var(--glide) ease-in-out; }
  @media (prefers-reduced-motion: reduce) { .gliding { transition: none; } }

  .on-cable, .on-cable :global([data-drag-handle]) { cursor: grab; }
  .carrying, .carrying :global(*) { cursor: grabbing !important; }

  .landing { position: absolute; z-index: 1; border-radius: 16px; background: rgb(var(--board-shadow) / 0.2); pointer-events: none; }
  .landing i { position: absolute; width: 20px; height: 20px; margin: -10px; border-radius: 50%; border: 4px solid var(--accent); }
  .landing i:nth-child(2n) { left: 100%; }
  .landing i:nth-child(n + 3) { top: 100%; }
</style>

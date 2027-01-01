<script lang="ts">
  import { CELL } from '$lib/rack/grid.js';
  import { moving } from '$lib/rack/moving.svelte.js';
  import { GLIDE, view } from '$lib/rack/view.svelte.js';
  import { modules } from '$lib/store/rack.svelte.js';
  import CableLayer from './CableLayer.svelte';
  import RackModule from './RackModule.svelte';
  import StarterPicker from './StarterPicker.svelte';
  import { viewGestures } from './gestures.js';

  type Props = { showCables?: boolean };

  let { showCables = true }: Props = $props();

  let wall: HTMLElement | undefined = $state();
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
  style:--glide="{GLIDE}ms"
  style:--hole="{hole}px"
  style:background-position="{view.x - hole / 2}px {view.y - hole / 2}px"
  bind:this={wall}
  use:viewGestures
>
  <div
    class="rack-canvas"
    bind:this={canvas}
    style:transform="translate({view.x}px, {view.y}px) scale({view.zoom})"
    style:--rack-zoom={view.zoom}
    style:width="{CELL}px"
    style:height="{CELL}px"
  >
    <!-- The pegs it would land on -->
    {#if moving.current}
      {@const { at, size, valid } = moving.current}
      <div
        class="landing"
        class:blocked={!valid}
        style:left="{at.x * CELL}px"
        style:top="{at.y * CELL}px"
        style:width="{size.w * CELL}px"
        style:height="{size.h * CELL}px"
      ><i></i><i></i><i></i><i></i></div>
    {/if}

    {#each modules.value as instance (instance.id)}
      <RackModule {instance} />
    {/each}

    <CableLayer {wall} {canvas} visible={showCables} />
  </div>

  {#if modules.value.length === 0}
    <StarterPicker />
  {:else if view.cramped}
    <!-- On a phone: one machine at a time, or all of them -->
    <button class="look" onclick={() => (view.overview && view.lastLook ? view.lookAt(view.lastLook.id) : view.showAll())}>
      {view.overview && view.lastLook ? `Back to ${view.lastLook.manifest.name}` : 'Whole wall'}
    </button>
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
  .rack-canvas {
    position: absolute;
    top: 0;
    left: 0;
    transform-origin: 0 0;
  }
  .gliding { transition: background-size var(--glide) ease-in-out, background-position var(--glide) ease-in-out; }
  .gliding .rack-canvas { transition: transform var(--glide) ease-in-out; }
  @media (prefers-reduced-motion: reduce) { .gliding, .gliding .rack-canvas { transition: none; } }

  /* A full-screen play view fills the screen, not the zoomed canvas, even where
     the browser has no real full screen */
  .rack-canvas:has(:global([data-play-view])) { transform: none !important; }

  .landing { position: absolute; z-index: 1; border-radius: 16px; background: rgb(var(--board-shadow) / 0.2); pointer-events: none; }
  .landing i { position: absolute; width: 20px; height: 20px; margin: -10px; border-radius: 50%; border: 4px solid var(--accent); }
  .landing i:nth-child(2n) { left: 100%; }
  .landing i:nth-child(n + 3) { top: 100%; }
  .blocked { background: rgb(179 32 42 / 0.28); }
  .blocked i { border-color: #ff4a35; }

  .look {
    position: absolute; z-index: 2; right: 14px; bottom: calc(14px + env(safe-area-inset-bottom));
    min-height: 46px; padding: 0 20px; border-radius: 23px; border: 2px solid var(--paper);
    background: var(--ink); color: var(--paper); font: inherit; font-weight: 600; cursor: pointer;
  }
  .look:focus-visible { outline: 3px solid var(--accent); }
</style>

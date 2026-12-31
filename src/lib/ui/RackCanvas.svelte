<script lang="ts">
  import { CELL, gridSize } from '$lib/rack/grid.js';
  import { moving } from '$lib/rack/moving.svelte.js';
  import { view } from '$lib/rack/view.svelte.js';
  import { modules } from '$lib/store/rack.svelte.js';
  import CableLayer from './CableLayer.svelte';
  import RackModule from './RackModule.svelte';
  import StarterPicker from './StarterPicker.svelte';
  import { viewGestures } from './gestures.js';

  type Props = { showCables?: boolean };

  let { showCables = true }: Props = $props();

  let canvas: HTMLElement | undefined = $state();

  const grid = $derived(gridSize(modules.value));
  const width = $derived(grid.w * CELL);
  const height = $derived(grid.h * CELL);
</script>

<!-- The viewport stays put; everything on the canvas zooms and pans together. -->
<div class="rack-viewport" use:viewGestures>
  <div
    class="rack-canvas"
    bind:this={canvas}
    style:transform="translate({view.x}px, {view.y}px) scale({view.zoom})"
    style:--rack-zoom={view.zoom}
    style:width="{width}px"
    style:height="{height}px"
  >
    <svg class="grid-lines" {width} {height}>
      {#each { length: grid.w + 1 } as _, i}
        <line x1={i * CELL} y1={0} x2={i * CELL} y2={height} />
      {/each}
      {#each { length: grid.h + 1 } as _, i}
        <line x1={0} y1={i * CELL} x2={width} y2={i * CELL} />
      {/each}
    </svg>

    <!-- Where the dragged module would land -->
    {#if moving.current}
      {@const { at, size, valid } = moving.current}
      <div
        class="drag-ghost"
        class:invalid={!valid}
        style:left="{at.x * CELL}px"
        style:top="{at.y * CELL}px"
        style:width="{size.w * CELL}px"
        style:height="{size.h * CELL}px"
      ></div>
    {/if}

    {#each modules.value as instance (instance.id)}
      <RackModule {instance} />
    {/each}

    <CableLayer {canvas} visible={showCables} />
  </div>

  {#if modules.value.length === 0}
    <StarterPicker />
  {/if}
</div>

<style>
  .rack-viewport {
    flex: 1;
    position: relative;
    overflow: hidden;
    touch-action: none;
  }

  .rack-canvas {
    position: absolute;
    top: 0;
    left: 0;
    transform-origin: 0 0;
    cursor: default;
  }
  /* A full-screen play view fills the screen, not the zoomed canvas, even where
     the browser has no real full screen */
  .rack-canvas:has(:global([data-play-view])) { transform: none !important; }

  .grid-lines {
    position: absolute;
    top: 0; left: 0;
    pointer-events: none;
    z-index: 0;
  }
  .grid-lines line { stroke: var(--grid-line, rgba(90, 74, 58, 0.12)); }

  .drag-ghost {
    position: absolute;
    border: 2px dashed var(--port-glow, #7fba5c);
    border-radius: var(--panel-radius, 6px);
    background: rgba(127, 186, 92, 0.06);
    pointer-events: none;
    z-index: 90;
    transition: left 0.08s, top 0.08s;
  }
  .drag-ghost.invalid {
    border-color: #c04040;
    background: rgba(192, 64, 64, 0.08);
  }
</style>

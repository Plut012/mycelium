<script lang="ts">
  import type { Snippet } from 'svelte';
  import { CELL } from '$lib/rack/grid.js';
  import { GLIDE, view } from '$lib/rack/view.svelte.js';

  // What is placed in rack coordinates, seen from where the view is
  type Props = { element?: HTMLElement; children: Snippet };
  let { element = $bindable(), children }: Props = $props();
</script>

<div
  class="canvas"
  class:gliding={view.gliding}
  bind:this={element}
  style:transform="translate({view.x}px, {view.y}px) scale({view.zoom})"
  style:--rack-zoom={view.zoom}
  style:--glide="{GLIDE}ms"
  style:width="{CELL}px"
  style:height="{CELL}px"
>{@render children()}</div>

<style>
  .canvas { position: absolute; top: 0; left: 0; transform-origin: 0 0; }
  .gliding { transition: transform var(--glide) ease-in-out; }
  @media (prefers-reduced-motion: reduce) { .gliding { transition: none; } }

  /* A full-screen play view fills the screen, not the zoomed canvas, even where
     the browser has no real full screen */
  .canvas:has(:global([data-play-view])) { transform: none !important; }
</style>

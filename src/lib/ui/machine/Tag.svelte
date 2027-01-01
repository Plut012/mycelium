<script lang="ts">
  import type { Snippet } from 'svelte';

  // A paper tag above the hand, saying where something is set. Put it in the element
  // that has the focus. It keeps its size when the wall is far away.
  let { held, children }: { held: boolean; children: Snippet } = $props();
</script>

<span class="tag" class:held>{@render children()}</span>

<style>
  .tag {
    position: absolute; z-index: 3; left: 50%; bottom: 100%; padding: 2px 9px; border-radius: 5px; border: 2px solid #17142b;
    background: #fff4d6; color: #17142b; font-size: 15px; font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums;
    pointer-events: none; visibility: hidden; transform-origin: 50% 100%; transform: translateX(-50%) scale(max(1, calc(1 / var(--rack-zoom, 1))));
  }
  .tag.held, :global(:focus-visible) > .tag { visibility: visible; }
</style>

<script lang="ts">
  import { patching } from '$lib/rack/patching.svelte.js';
</script>

<!-- What to do next while a cable is waiting for its other end. -->
{#if patching.pending}
  <div class="patch-hint">
    Now choose where the cable goes.
    <button onclick={() => patching.cancel()}>Cancel</button>
  </div>
{/if}

<style>
  .patch-hint {
    position: fixed;
    bottom: calc(14px + env(safe-area-inset-bottom));
    left: 50%;
    transform: translateX(-50%);
    width: max-content;
    z-index: 100;
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 46px;
    max-width: calc(100vw - 28px);
    padding: 0 6px 0 18px;
    border-radius: 23px;
    background: var(--paper);
    color: var(--ink);
    box-shadow: 0 0 0 2px var(--ink);
    pointer-events: none;
  }
  /* Clear of the button that shows the whole wall */
  @media (max-width: 640px) { .patch-hint { bottom: calc(74px + env(safe-area-inset-bottom)); } }
  button { min-height: 36px; padding: 0 14px; border: 0; border-radius: 18px; background: var(--ink); color: var(--paper); font: inherit; pointer-events: auto; cursor: pointer; }
  button:focus-visible { outline: 3px solid var(--accent); }
</style>

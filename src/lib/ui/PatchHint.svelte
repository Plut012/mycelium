<script lang="ts">
  import { patching } from '$lib/rack/patching.svelte.js';
</script>

<!-- What to do next with a cable that was picked up with a click. -->
{#if patching.held?.by === 'click'}
  <div class="patch-hint" role="status">
    Choose a lit jack.
    <button onclick={() => patching.cancel()}>{patching.held.pulled ? 'Put it back' : 'Never mind'}</button>
  </div>
{/if}

<style>
  .patch-hint {
    position: absolute; bottom: 14px; left: 50%; z-index: 30; transform: translateX(-50%);
    display: flex; align-items: center; gap: 12px; width: max-content; max-width: calc(100vw - 28px); min-height: 46px; padding: 0 6px 0 18px;
    border-radius: 23px; background: var(--paper); color: var(--ink); box-shadow: 0 0 0 2px var(--ink);
  }
  button { min-height: 36px; padding: 0 14px; border: 0; border-radius: 18px; background: var(--ink); color: var(--paper); font: inherit; cursor: pointer; }
  button:focus-visible { outline: 3px solid var(--accent); }
</style>

<script lang="ts">
  import { patching } from '$lib/rack/patching.svelte.js';
</script>

<!-- What to do next while a cable is waiting for its other end. -->
{#if patching.pending}
  <div class="patch-hint">
    Patching from <strong>{patching.pending.portId}</strong> — choose a port to connect.
    <button class="patch-cancel" onclick={() => patching.cancel()}>Cancel</button>
  </div>
{/if}

<style>
  .patch-hint {
    position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.8);
    border: 1px solid var(--port-glow, #7fba5c);
    border-radius: 4px; padding: 6px 16px;
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 11px; color: var(--label-color, #a89880);
    box-shadow: 0 0 12px rgba(127, 255, 127, 0.15);
    pointer-events: none; z-index: 100;
  }
  .patch-cancel {
    margin-left: 8px; padding: 6px 12px; pointer-events: auto; cursor: pointer;
    font: inherit; color: inherit; background: transparent;
    border: 1px solid var(--port-stroke, #5a4a3a); border-radius: 3px;
  }
  .patch-hint strong { color: var(--port-glow, #7fba5c); }
</style>

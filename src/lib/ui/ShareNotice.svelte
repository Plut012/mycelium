<script lang="ts">
  import { sharing } from '$lib/rack/sharing.svelte.js';
</script>

<div class="region" role="status">
  {#if sharing.message}
    <div class="notice">
      <span>{sharing.message.text}</span>
      {#if sharing.message.link}
        <input
          readonly
          aria-label="Link to this rack"
          value={sharing.message.link}
          onfocus={(e) => e.currentTarget.select()}
        />
      {/if}
      <button aria-label="Close message" onclick={() => sharing.dismiss()}>&times;</button>
    </div>
  {/if}
</div>

<style>
  .region {
    position: fixed;
    top: 56px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 150;
    max-width: calc(100vw - 32px);
  }
  .notice {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    background: rgba(0, 0, 0, 0.92);
    border: 1px solid var(--port-glow, #7fba5c);
    border-radius: 4px;
    font-size: 13px;
    color: var(--module-title-color, #c8b89a);
  }
  input, button {
    font: inherit;
    color: inherit;
    background: transparent;
    border: 1px solid var(--port-stroke, #5a4a3a);
    border-radius: 3px;
    padding: 6px 10px;
  }
  input { font-size: 16px; min-width: 0; }
  button { cursor: pointer; }
</style>

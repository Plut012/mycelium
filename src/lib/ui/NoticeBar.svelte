<script lang="ts">
  import { notice } from '$lib/rack/notice.svelte.js';
</script>

<div class="region" role="status">
  {#if notice.current}
    <div class="notice">
      <span>{notice.current.text}</span>
      {#if notice.current.link}
        <input
          readonly
          aria-label="Link to this rack"
          value={notice.current.link}
          onfocus={(e) => e.currentTarget.select()}
        />
      {/if}
      <button aria-label="Close message" onclick={() => notice.dismiss()}>&times;</button>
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
    width: max-content;
    max-width: min(560px, calc(100vw - 32px));
  }
  .notice {
    display: grid;
    grid-template-columns: 1fr auto;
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
  input { grid-area: 2 / 1 / 3 / -1; font-size: 16px; min-width: 0; }
  button { cursor: pointer; }
</style>

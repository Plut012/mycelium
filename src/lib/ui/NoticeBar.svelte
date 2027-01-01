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
          aria-label="Link to this wall"
          value={notice.current.link}
          onfocus={(e) => e.currentTarget.select()}
        />
      {/if}
      {#if notice.current.action}
        <button class="action" onclick={() => notice.act()}>{notice.current.action.label}</button>
      {/if}
      <button aria-label="Close message" onclick={() => notice.dismiss()}>&times;</button>
    </div>
  {/if}
</div>

<style>
  .region {
    position: absolute;
    bottom: 14px; /* in reach of a thumb, and clear of the menu */
    left: 50%;
    transform: translateX(-50%);
    z-index: 60;
    width: max-content;
    max-width: min(560px, calc(100vw - 32px));
  }
  .notice {
    display: grid;
    grid-template-columns: 1fr auto auto;
    align-items: center;
    gap: 8px 6px;
    padding: 8px 8px 8px 16px;
    border-radius: 10px;
    background: var(--paper);
    color: var(--ink);
    box-shadow: 0 0 0 2px var(--ink), 8px 10px 0 rgb(18 14 52 / 0.35);
    line-height: 1.35;
  }
  input { grid-area: 2 / 1 / 3 / -1; min-width: 0; padding: 8px 10px; border: 2px solid var(--ink); border-radius: 7px; background: #fff; color: inherit; font: inherit; font-size: 16px; }
  button { width: 36px; height: 36px; border: 0; border-radius: 7px; background: none; color: inherit; font: inherit; font-size: 20px; cursor: pointer; }
  .action { width: auto; padding: 0 16px; border-radius: 18px; background: var(--ink); color: var(--paper); font-size: 16px; font-weight: 600; }
  button:hover { background: rgb(23 20 43 / 0.12); }
  .action:hover { background: #3a3559; }
  button:focus-visible { outline: 3px solid var(--ink); outline-offset: -2px; }
</style>

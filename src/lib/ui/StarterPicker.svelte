<script lang="ts">
  import { saves } from '$lib/rack/saves.svelte.js';
  import { startersFor } from '$lib/starters/index.js';
  import { touchFirst } from './device.js';
</script>

<!-- What an empty rack offers. -->
<div class="starters">
  <h2>Play something</h2>
  {#each startersFor(touchFirst.current) as starter (starter.id)}
    <button onclick={() => saves.openStarter(starter)}>
      <span class="name">{starter.name}</span>
      <span class="description">{starter.description}</span>
    </button>
  {/each}
  <p>Or open Modules to build your own.</p>
</div>

<style>
  .starters {
    position: absolute;
    inset: 0;
    margin: auto;
    width: min(320px, calc(100% - 32px));
    height: fit-content;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  h2, p { margin: 0; text-align: center; font-size: 13px; font-weight: normal; }
  h2 { color: var(--module-title-color, #c8b89a); }
  button {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 14px 16px;
    text-align: left;
    cursor: pointer;
    font: inherit;
    color: inherit;
    background: rgba(26, 18, 16, 0.9);
    border: 1px solid var(--port-stroke, #5a4a3a);
    border-radius: 6px;
  }
  button:hover, button:focus-visible { border-color: var(--port-glow, #7fba5c); }
  .name { font-size: 15px; color: var(--module-title-color, #c8b89a); }
  .description { font-size: 12px; line-height: 1.4; }
</style>

<script lang="ts">
  import { walls } from '$lib/rack/walls.svelte.js';
  import { startersFor } from '$lib/starters/index.js';
  import { touchFirst } from './device.js';
</script>

<!-- What an empty wall offers. -->
<div class="starters">
  <h2>Play something</h2>
  {#each startersFor(touchFirst.current) as starter (starter.id)}
    <button onclick={() => walls.openStarter(starter)}>
      <span class="name">{starter.name}</span>
      <span class="description">{starter.description}</span>
    </button>
  {/each}
  <p>
    Or pull out a drawer and hang a machine.
    {#if touchFirst.current}Hold one to lift it. Tap it twice to come closer.{/if}
  </p>
</div>

<style>
  .starters {
    position: absolute;
    inset: 0;
    margin: auto;
    width: min(340px, calc(100% - 32px));
    height: fit-content;
    padding: 22px;
    display: grid;
    gap: 10px;
    border-radius: 16px;
    background: var(--ink);
    box-shadow: 14px 18px 0 rgb(var(--board-shadow) / 0.5);
  }
  h2, p { margin: 0; }
  h2 { margin-bottom: 4px; font-size: 20px; font-weight: 600; }
  p { margin-top: 6px; line-height: 1.4; }
  button {
    display: grid;
    align-content: start;
    gap: 2px;
    padding: 12px 16px;
    border: 0;
    border-radius: 10px;
    background: var(--paper);
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  button:hover { background: #fff0cf; }
  button:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
  /* A phone on its side: in a row */
  @media (max-height: 520px) {
    .starters { width: min(780px, calc(100% - 24px)); max-height: calc(100% - 16px); padding: 14px 18px; grid-template-columns: repeat(3, 1fr); overflow-y: auto; }
    h2, p { grid-column: 1 / -1; }
  }
  .name { font-size: 18px; font-weight: 600; }
  .description { line-height: 1.35; }
</style>

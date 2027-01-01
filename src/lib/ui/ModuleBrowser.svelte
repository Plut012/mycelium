<script lang="ts">
  import { modulesByCategory } from '$lib/modules/registry.js';
  import { placeModule } from '$lib/rack/placing.js';
</script>

<aside class="module-browser" aria-label="Modules">
  {#each modulesByCategory() as [category, entries] (category)}
    <h2>{category}</h2>
    {#each entries as { manifest } (manifest.id)}
      <button class="module-card" onclick={() => placeModule(manifest.id)} title={manifest.description}>
        {manifest.name}
      </button>
    {/each}
  {/each}
</aside>

<style>
  .module-browser {
    flex-shrink: 0;
    width: 158px;
    padding: 4px 8px 16px;
    overflow-y: auto;
    background: var(--ink);
    scrollbar-width: thin;
    scrollbar-color: #56506f transparent;
  }
  h2 { margin: 14px 10px 4px; font-size: 12px; font-weight: 500; letter-spacing: 0.12em; text-transform: uppercase; opacity: 0.72; }
  button {
    display: block; width: 100%; min-height: 32px; padding: 0 10px; border: 0; border-radius: 7px; background: none;
    color: inherit; font: inherit; font-weight: 500; text-align: left; cursor: pointer;
  }
  button:hover { background: var(--ink-raised); }
  button:focus-visible { outline: 3px solid var(--accent); outline-offset: -2px; }

  @media (max-width: 640px) {
    .module-browser { width: 100%; height: 40%; }
    button { min-height: 44px; }
  }
</style>

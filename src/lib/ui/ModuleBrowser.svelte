<script lang="ts">
  import { modulesByCategory } from '$lib/modules/registry.js';
  import { placeModule } from '$lib/rack/placing.js';
</script>

<aside class="module-browser">
  <div class="browser-title">Modules</div>
  {#each modulesByCategory() as [category, entries] (category)}
    <div class="browser-category">
      <div class="category-label">{category}</div>
      <div class="category-modules">
        {#each entries as { manifest } (manifest.id)}
          <button class="module-card" onclick={() => placeModule(manifest.id)} title={manifest.description}>
            <span class="module-card-name">{manifest.name}</span>
            <span class="module-card-desc">{manifest.description}</span>
          </button>
        {/each}
      </div>
    </div>
  {/each}
</aside>

<style>
  .module-browser {
    width: 200px; flex-shrink: 0;
    background: rgba(0, 0, 0, 0.5);
    border-right: 1px solid rgba(90, 74, 58, 0.4);
    overflow-y: auto; padding: 12px 8px;
    display: flex; flex-direction: column; gap: 12px;
  }
  .module-browser::-webkit-scrollbar { width: 4px; }
  .module-browser::-webkit-scrollbar-track { background: transparent; }
  .module-browser::-webkit-scrollbar-thumb { background: var(--port-stroke, #5a4a3a); border-radius: 2px; }

  @media (max-width: 640px) {
    .module-browser {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      width: 100%;
      height: 40vh;
      border-right: none;
      border-top: 1px solid rgba(90, 74, 58, 0.4);
      z-index: 20;
    }
  }

  .browser-title {
    font-size: 10px; color: var(--module-title-color, #c8b89a);
    text-transform: uppercase; letter-spacing: 0.15em;
    padding-bottom: 6px; border-bottom: 1px solid rgba(90, 74, 58, 0.4);
  }
  .browser-category { display: flex; flex-direction: column; gap: 4px; }
  .category-label {
    font-size: 9px; color: var(--label-color, #a89880);
    text-transform: uppercase; letter-spacing: 0.18em; opacity: 0.6; padding: 2px 4px;
  }
  .category-modules { display: flex; flex-direction: column; gap: 3px; }

  .module-card {
    display: flex; flex-direction: column; gap: 2px;
    background: rgba(42, 31, 26, 0.6);
    border: 1px solid var(--port-stroke, #5a4a3a);
    border-radius: 4px; padding: 7px 10px; cursor: pointer; text-align: left;
    transition: border-color 0.12s, background 0.12s;
  }
  .module-card:hover { border-color: var(--port-glow, #7fba5c); background: rgba(127, 186, 92, 0.06); }
  .module-card-name {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 11px; color: var(--module-title-color, #c8b89a);
    text-transform: uppercase; letter-spacing: 0.08em;
  }
  .module-card-desc {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 9px; color: var(--label-color, #a89880);
    opacity: 0.7; line-height: 1.3; white-space: normal;
  }
</style>

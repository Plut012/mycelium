<script lang="ts">
  import { view } from '$lib/rack/view.svelte.js';
  import { audioState, switchMains } from '$lib/store/rack.svelte.js';
  import { BatSwitch, Lamp } from './machine/index.js';
  import WallMenu from './WallMenu.svelte';
  import WallName from './WallName.svelte';

  const on = $derived(audioState.value === 'running');
</script>

<header>
  <div class="mains">
    <Lamp lit={on} label="Mains" colour="amber" />
    <BatSwitch {on} label="Mains" onChange={switchMains} />
    <span>Mains</span>
  </div>
  <WallName />
  {#if view.cramped}
    <!-- On a phone: one machine at a time, or all of them. Up here it can't cover a control -->
    <button
      class="look"
      title={view.overview && view.cameFrom ? `Back to ${view.cameFrom.manifest.name}` : 'See every machine'}
      onclick={() => view.wholeWall()}
    >
      {view.overview ? (view.cameFrom ? 'Back' : 'Closer') : 'Whole wall'}
    </button>
  {/if}
  <WallMenu />
</header>

<style>
  header {
    position: relative; z-index: 50; flex-shrink: 0; display: flex; align-items: center; gap: 14px; height: 54px; padding: 0 10px 0 16px;
    background: var(--ink);
  }
  .mains { display: flex; align-items: center; gap: 10px; font-weight: 600; }
  .mains > :global(.switch) { width: 36px; }
  .look {
    min-height: 40px; padding: 0 12px; border: 0; border-radius: 20px; background: none; box-shadow: inset 0 0 0 2px var(--paper); color: inherit;
    font: inherit; white-space: nowrap; cursor: pointer;
  }
  .look:focus-visible { outline: 3px solid var(--accent); }
  @media (max-width: 640px) {
    header { gap: 8px; }
    .mains span:last-child { display: none; }
  }
</style>

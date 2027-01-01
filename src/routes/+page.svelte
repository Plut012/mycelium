<script lang="ts">
  import { onMount } from 'svelte';
  import { view } from '$lib/rack/view.svelte.js';
  import { loadFromURL } from '$lib/store/rack.svelte.js';
  import { activeTheme } from '$lib/store/theme.js';
  import { applyTheme } from '$lib/themes/index.js';
  import Header from '$lib/ui/Header.svelte';
  import ModuleBrowser from '$lib/ui/ModuleBrowser.svelte';
  import NoticeBar from '$lib/ui/NoticeBar.svelte';
  import PatchHint from '$lib/ui/PatchHint.svelte';
  import RackCanvas from '$lib/ui/RackCanvas.svelte';
  import SavesDialog from '$lib/ui/SavesDialog.svelte';
  import { narrow, touchFirst } from '$lib/ui/device.js';

  let workspace: HTMLElement | undefined = $state();
  let showCables = $state(true);
  // On a phone the list would cover the rack, so it waits to be asked for
  let browserOpen = $state(!touchFirst.current && !narrow.current);

  $effect(() => {
    if (workspace) applyTheme($activeTheme, workspace);
  });

  // A share link carries a whole rack after the #
  onMount(() => {
    if (location.hash.length > 1) loadFromURL(location.hash).then(view.open);
  });
</script>

<div class="workspace" bind:this={workspace}>
  <Header bind:showCables bind:browserOpen />
  <main class="main">
    {#if browserOpen}<ModuleBrowser />{/if}
    <RackCanvas {showCables} />
  </main>
  <PatchHint />
  <SavesDialog />
  <NoticeBar />
</div>

<style>
  :global(*, *::before, *::after) { box-sizing: border-box; }
  :global(body) { margin: 0; padding: 0; overflow: hidden; background: #17142b; }

  .workspace {
    display: flex;
    flex-direction: column;
    width: 100vw;
    height: 100vh;
    height: 100dvh;
    overflow: hidden;
    color: var(--paper);
    font: 500 15px 'Jost Variable', 'Futura', sans-serif;
  }
  .main { display: flex; flex: 1; min-height: 0; overflow: hidden; }
  @media (max-width: 640px) {
    .main { flex-direction: column-reverse; } /* the module list goes underneath */
  }
</style>

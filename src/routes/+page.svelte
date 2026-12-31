<script lang="ts">
  import { onMount } from 'svelte';
  import { loadFromURL } from '$lib/store/rack.svelte.js';
  import { activeTheme, applyThemeToElement } from '$lib/store/theme.js';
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
    if (workspace) applyThemeToElement($activeTheme, workspace);
  });

  // A share link carries a whole rack after the #
  onMount(() => {
    if (location.hash.length > 1) loadFromURL(location.hash);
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
  :global(body) { margin: 0; padding: 0; overflow: hidden; background: #050c05; }

  .workspace {
    display: flex;
    flex-direction: column;
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    background: var(--rack-bg, radial-gradient(ellipse at center, #0d1a0d 0%, #080f08 60%, #050c05 100%));
    font-family: var(--label-font, 'Courier New', monospace);
    color: var(--label-color, #a89880);
  }
  .main { display: flex; flex: 1; overflow: hidden; }
  @media (max-width: 640px) {
    .main { flex-direction: column-reverse; } /* the module list goes underneath */
  }
</style>

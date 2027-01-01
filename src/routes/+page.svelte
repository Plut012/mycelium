<script lang="ts">
  import { onMount } from 'svelte';
  import { walls } from '$lib/rack/walls.svelte.js';
  import { switchMains } from '$lib/store/rack.svelte.js';
  import { activeTheme } from '$lib/store/theme.js';
  import { applyTheme } from '$lib/themes/index.js';
  import Drawers from '$lib/ui/Drawers.svelte';
  import FitTray from '$lib/ui/FitTray.svelte';
  import Hand from '$lib/ui/Hand.svelte';
  import Header from '$lib/ui/Header.svelte';
  import NoticeBar from '$lib/ui/NoticeBar.svelte';
  import PatchHint from '$lib/ui/PatchHint.svelte';
  import RackCanvas from '$lib/ui/RackCanvas.svelte';
  import { rightClicks } from '$lib/ui/gestures.js';

  let workspace: HTMLElement | undefined = $state();

  $effect(() => {
    if (workspace) applyTheme($activeTheme, workspace);
  });

  /** A share link carries a whole rack after the #. Once open it's a wall like any other. */
  function takeLink(): string {
    const { hash } = location;
    if (hash.length > 1) history.replaceState(history.state, '', location.pathname + location.search);
    return hash;
  }

  onMount(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    walls.start(takeLink()).then((end) => {
      if (gone) return end();
      stop = end;
      void switchMains(false); // nothing sounds until someone asks for it
    });
    return () => { gone = true; stop?.(); };
  });
</script>

<svelte:window
  onpagehide={() => walls.flush()}
  onhashchange={() => { const link = takeLink(); if (link.length > 1) void walls.openLink(link); }}
  onbeforeunload={(e) => { walls.flush(); if (walls.atRisk) e.preventDefault(); }}
/>
<svelte:document onvisibilitychange={() => { if (document.hidden) walls.flush(); }} />

<div class="workspace" bind:this={workspace}>
  <Header />
  <main class="main" use:rightClicks>
    <div class="board">
      <RackCanvas />
      <PatchHint />
      <NoticeBar />
    </div>
    <Drawers />
    <FitTray />
    <Hand />
  </main>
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
    font: 500 16px 'Jost Variable', 'Futura', sans-serif;
  }
  /* A hand that carries things across here mustn't select the lettering. Fields still can */
  .workspace { user-select: none; -webkit-user-select: none; }
  .workspace :global(input) { user-select: text; -webkit-user-select: text; }
  .main { position: relative; display: flex; flex: 1; flex-direction: column; min-height: 0; }
  .board { position: relative; display: flex; flex: 1; min-height: 0; }
</style>

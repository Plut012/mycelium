<script lang="ts">
  import { page } from '$app/state';
  import { CELL } from '$lib/rack/grid.js';
  import { exhibits } from '$lib/showcase/index.js';
  import { applyTheme, themes } from '$lib/themes/index.js';
  import { activeTheme } from '$lib/store/theme.js';

  // Each exhibit has its own link: /showcase#freeze
  const exhibit = $derived(exhibits.find((e) => `#${e.id}` === page.url.hash) ?? exhibits[0]);

  let board: HTMLElement | undefined = $state();
  $effect(() => { if (board) applyTheme($activeTheme, board); });
</script>

<svelte:head><title>{exhibit.title} · Mycelium</title></svelte:head>

<main bind:this={board} style:--cell="{CELL}px">
  <nav>
    {#if exhibits.length > 1}{#each exhibits as e}<a href="#{e.id}" aria-current={e === exhibit}>{e.title}</a>{/each}{/if}
    {#each themes as theme}<button aria-pressed={$activeTheme === theme} onclick={() => activeTheme.set(theme)}>{theme.name}</button>{/each}
  </nav>
  {#key exhibit.id}<exhibit.view />{/key}
  <p>{exhibit.notice}</p>
</main>

<style>
  :global(body) { margin: 0; background: #17142b; }
  :global(*, *::before, *::after) { box-sizing: border-box; }
  main {
    min-height: 100vh; display: grid; align-content: center; justify-items: center; gap: 14px; padding: 18px 12px 26px;
    font: 500 17px/1.4 'Jost Variable', sans-serif;
    background: radial-gradient(circle, var(--board-hole) 0 5px, var(--board-rim) 5.6px 7px, transparent 7.6px) 0 0 / var(--cell) var(--cell) var(--board);
  }
  p { margin: 0; max-width: 42em; padding: 8px 16px; border-radius: 10px; background: var(--ink); color: var(--paper); text-align: center; }
  nav { display: flex; gap: 8px; }
  a, button { padding: 6px 14px; border: 0; border-radius: 8px; background: var(--ink); color: var(--paper); font: inherit; text-decoration: none; cursor: pointer; }
  button[aria-pressed='true'], a[aria-current='true'] { background: var(--paper); color: var(--ink); }
  button:focus-visible, a:focus-visible { outline: 3px solid var(--accent); }
  @media (max-width: 860px) { main { padding-bottom: 116px; } }
</style>

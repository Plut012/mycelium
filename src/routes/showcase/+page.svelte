<script lang="ts">
  import { page } from '$app/state';
  import { exhibits } from '$lib/showcase/index.js';
  import Dusk from '$lib/ui/machine/Dusk.svelte';

  // Each exhibit has its own link: /showcase#freeze
  const exhibit = $derived(exhibits.find((e) => `#${e.id}` === page.url.hash) ?? exhibits[0]);
</script>

<svelte:head><title>{exhibit.title} · Mycelium</title></svelte:head>

<Dusk />
<main>
  {#if exhibits.length > 1}
    <nav>{#each exhibits as e}<a href="#{e.id}" aria-current={e === exhibit}>{e.title}</a>{/each}</nav>
  {/if}
  {#key exhibit.id}<exhibit.view />{/key}
  <p>{exhibit.notice}</p>
</main>

<style>
  :global(body) { margin: 0; background: #20205f; }
  :global(*, *::before, *::after) { box-sizing: border-box; }
  main { position: relative; min-height: 100vh; display: grid; align-content: center; justify-items: center; gap: 14px; padding: 18px 12px 26px; }
  p { margin: 0; max-width: 42em; text-align: center; color: #fff4d6; font: 500 17px/1.4 'Jost Variable', sans-serif; text-shadow: 0 1px 6px #17142b; }
  @media (max-width: 860px) { main { padding-bottom: 116px; } }
  nav { display: flex; gap: 16px; }
  a { color: #fff4d6; }
</style>

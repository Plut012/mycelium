<script lang="ts">
  import { tidy } from '$lib/rack/placing.js';
  import { saves } from '$lib/rack/saves.svelte.js';
  import { shareRack } from '$lib/rack/sharing.js';
  import { view } from '$lib/rack/view.svelte.js';
  import { audioState, rackName, setRackTheme, switchMains } from '$lib/store/rack.svelte.js';
  import { activeTheme } from '$lib/store/theme.js';
  import { themes } from '$lib/themes/index.js';
  import { BatSwitch, Lamp } from './machine/index.js';

  type Props = {
    showCables: boolean;
    browserOpen: boolean;
  };

  let { showCables = $bindable(), browserOpen = $bindable() }: Props = $props();

  // On narrow screens the controls fold into a menu
  let menuOpen = $state(false);

  const on = $derived(audioState.value === 'running');

  /** Do something, and close the menu if it was chosen there. */
  function choose(action: () => void) {
    action();
    menuOpen = false;
  }

  function closeIfOutside(e: MouseEvent) {
    if (!(e.target as Element).closest('.menu, .menu-button')) menuOpen = false;
  }
</script>

<svelte:window onclick={closeIfOutside} />

{#snippet controls()}
  <button aria-pressed={browserOpen} onclick={() => choose(() => { browserOpen = !browserOpen; })} title="Machines to add">Modules</button>
  <button aria-pressed={showCables} onclick={() => { showCables = !showCables; }} title="Show or hide the cables">Cables</button>
  <button onclick={() => choose(tidy)} title="Arrange machines so signal reads left to right">Tidy</button>
  <button onclick={() => choose(view.showAll)} title="Show the whole wall">Show all</button>
  <i class="gap"></i>
  <button onclick={() => choose(() => saves.startNew())} title="Start an empty rack">New</button>
  <button onclick={() => choose(() => saves.open('save'))} title="Save rack">Save</button>
  <button onclick={() => choose(() => saves.open('load'))} title="Load rack">Load</button>
  <button onclick={() => choose(() => shareRack())} title="Share rack as URL">Share</button>
  <i class="gap"></i>
  <div class="boards" role="group" aria-label="Board">
    {#each themes as theme (theme.id)}
      <button
        class="board"
        aria-pressed={$activeTheme.id === theme.id}
        aria-label="{theme.name} board"
        title="{theme.name} board"
        style:--face={theme.properties['--board']}
        style:--dot={theme.properties['--board-hole']}
        onclick={() => choose(() => setRackTheme(theme.id))}
      ><i></i></button>
    {/each}
  </div>
{/snippet}

<header>
  <div class="mains">
    <Lamp lit={on} label="Mains" colour="amber" />
    <BatSwitch {on} label="Mains" onChange={switchMains} />
    <span>Mains</span>
  </div>
  <span class="brand">Mycelium</span>
  <span class="rack-name" title={rackName.value}>{rackName.value}</span>

  <div class="controls">{@render controls()}</div>

  {#if view.cramped}
    <!-- On a phone: one machine at a time, or all of them. Up here it can't cover a control -->
    <button
      class="look"
      title={view.overview && view.lastLook ? `Back to ${view.lastLook.manifest.name}` : 'See every machine'}
      onclick={() => (view.overview && view.lastLook ? view.lookAt(view.lastLook.id) : view.showAll())}
    >
      {view.overview && view.lastLook ? 'Back' : 'Whole wall'}
    </button>
  {/if}
  <button class="menu-button" aria-expanded={menuOpen} onclick={() => { menuOpen = !menuOpen; }}>Menu</button>
  {#if menuOpen}<div class="menu">{@render controls()}</div>{/if}
</header>

<style>
  header {
    position: relative;
    z-index: 10;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 14px;
    height: 54px;
    padding: 0 12px 0 16px;
    background: var(--ink);
  }
  .mains { display: flex; align-items: center; gap: 10px; font-weight: 600; }
  .mains > :global(.switch) { width: 36px; }
  .brand { margin-left: 10px; font-size: 17px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; }
  .rack-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; opacity: 0.8; }

  .controls { display: flex; align-items: center; gap: 4px; }
  .gap { width: 14px; }
  button {
    min-height: 36px; padding: 0 12px; border: 0; border-radius: 8px; background: none; color: inherit;
    font: inherit; font-weight: 500; white-space: nowrap; cursor: pointer;
  }
  button:hover { background: var(--ink-raised); }
  button[aria-pressed='true'] { background: var(--ink-raised); box-shadow: inset 0 -3px 0 var(--accent); }
  button:focus-visible { outline: 3px solid var(--accent); outline-offset: -1px; }

  /* A scrap of each board to choose from */
  .boards { display: flex; gap: 4px; }
  .board, .board[aria-pressed='true'] { padding: 0 5px; background: none; box-shadow: none; }
  .board i {
    display: block; width: 34px; height: 24px; border-radius: 5px; border: 2px solid #8b8fa1;
    background: radial-gradient(circle, var(--dot) 0 1.6px, transparent 2.2px) 0 0 / 10px 10px var(--face);
  }
  .board[aria-pressed='true'] i { border-color: var(--accent); box-shadow: 0 0 0 1.5px var(--accent); }

  .look { min-height: 40px; border-radius: 20px; box-shadow: inset 0 0 0 2px var(--paper); }
  .menu-button { display: none; }
  .menu {
    position: absolute; top: 100%; right: 0; min-width: 190px; padding: 8px;
    display: flex; flex-direction: column; gap: 2px;
    background: var(--ink); border-radius: 0 0 0 12px;
  }
  .menu button { min-height: 44px; text-align: left; }
  .menu .gap { height: 6px; }

  /* The full row of controls needs this much to leave room for the rack's name */
  @media (max-width: 1060px) {
    .controls { display: none; }
    .menu-button { display: block; min-height: 44px; }
  }
  @media (max-width: 640px) {
    .brand, .mains span:last-child { display: none; }
  }
</style>

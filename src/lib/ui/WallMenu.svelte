<script lang="ts">
  import { history } from '$lib/rack/history.svelte.js';
  import { patching } from '$lib/rack/patching.svelte.js';
  import { shareRack } from '$lib/rack/sharing.js';
  import { view } from '$lib/rack/view.svelte.js';
  import { walls } from '$lib/rack/walls.svelte.js';
  import { arrangeRack, modules, rackName, setRackTheme } from '$lib/store/rack.svelte.js';
  import { activeTheme } from '$lib/store/theme.js';
  import { themes } from '$lib/themes/index.js';

  let open = $state(false);
  let root: HTMLElement;
  let toggle: HTMLButtonElement;

  function press() {
    open = !open;
    if (open) void walls.refresh();
  }
  /** Do something and get out of the way. */
  function choose(action: () => unknown) {
    open = false;
    action();
  }
  function tidy() {
    arrangeRack();
    view.showAll();
    history.offer('Tidied.');
  }
  function key(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !open) return;
    e.preventDefault();
    open = false;
    toggle.focus();
  }

  const others = $derived(walls.list.filter((w) => w.id !== walls.current));

  function when(savedAt: number): string {
    if (!savedAt) return 'Some time ago';
    const date = new Date(savedAt);
    const today = date.toDateString() === new Date().toDateString();
    return date.toLocaleString(undefined, today ? { timeStyle: 'short' } : { dateStyle: 'medium' });
  }
</script>

<svelte:window onpointerdown={(e) => { if (open && !root.contains(e.target as Node)) open = false; }} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="root" bind:this={root} onkeydown={key}>
  <button class="toggle" aria-expanded={open} onclick={press} bind:this={toggle}>Menu</button>
  {#if open}
    <div class="menu">
      <div class="pair">
        <button disabled={!history.canUndo} onclick={() => history.undo()}>Undo</button>
        <button disabled={!history.canRedo} onclick={() => history.redo()}>Redo</button>
      </div>
      <button disabled={!modules.value.length} onclick={() => choose(tidy)}>Tidy</button>
      <button onclick={() => choose(() => { patching.shown = !patching.shown; })}>{patching.shown ? 'Hide' : 'Show'} cables</button>
      <button disabled={!modules.value.length} onclick={() => choose(() => shareRack())}>Share a link</button>
      <div class="boards" role="group" aria-label="Board">
        <span>Board</span>
        {#each themes as theme (theme.id)}
          <button
            class="board"
            aria-pressed={$activeTheme.id === theme.id}
            aria-label="{theme.name} board"
            title="{theme.name} board"
            style:--face={theme.properties['--board']}
            style:--dot={theme.properties['--board-hole']}
            onclick={() => setRackTheme(theme.id)}
          ><i></i></button>
        {/each}
      </div>

      <h2>Walls</h2>
      <button class="new" onclick={() => choose(() => walls.startNew())}><b>+</b> New wall</button>
      <ul>
        <li class="here" aria-current="true"><span class="title">{rackName.value}</span><small>This one</small></li>
        {#each others as { id, name, savedAt } (id)}
          <li>
            <button class="wall" onclick={() => choose(() => walls.open(id))}><span class="title">{name}</span><small>{when(savedAt)}</small></button>
            <button class="away" aria-label="Throw away {name}" title="Throw away" onclick={() => walls.remove(id)}>&times;</button>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</div>

<style>
  button {
    min-height: 42px; padding: 0 14px; border: 0; border-radius: 8px; background: none; color: inherit;
    font: inherit; text-align: left; white-space: nowrap; cursor: pointer;
  }
  button:hover:not(:disabled), .toggle[aria-expanded='true'] { background: var(--ink-raised); }
  button:disabled { opacity: 0.4; cursor: default; }
  button:focus-visible { outline: 3px solid var(--accent); outline-offset: -2px; }
  .toggle { font-weight: 600; }

  .menu {
    position: absolute; top: 100%; right: 0; display: flex; flex-direction: column; width: min(300px, 100vw); max-height: calc(100dvh - 54px); padding: 8px 10px 12px; overflow-y: auto;
    background: var(--ink); border-radius: 0 0 0 14px; box-shadow: -10px 14px 0 rgb(var(--board-shadow) / 0.4);
  }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 4px; }
  .pair button { background: var(--ink-raised); text-align: center; }
  .pair button:hover:not(:disabled) { background: #3a3559; }

  /* A scrap of each board to choose from */
  .boards { display: flex; align-items: center; gap: 4px; padding-left: 14px; }
  .boards span { flex: 1; }
  .board { padding: 0 5px; background: none !important; }
  .board i {
    display: block; width: 38px; height: 26px; border-radius: 5px; border: 2px solid #8b8fa1;
    background: radial-gradient(circle, var(--dot) 0 1.6px, transparent 2.2px) 0 0 / 10px 10px var(--face);
  }
  .board[aria-pressed='true'] i { border-color: var(--accent); box-shadow: 0 0 0 1.5px var(--accent); }

  h2 { margin: 12px 0 2px; padding: 12px 14px 0; border-top: 2px solid var(--ink-raised); font-size: 17px; font-weight: 600; }
  .new b { display: inline-block; width: 20px; color: var(--accent); font-size: 20px; line-height: 1; }
  ul { margin: 0; padding: 0; list-style: none; }
  li { display: flex; align-items: center; }
  .wall, .here { flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 10px; }
  .wall { padding-block: 10px; }
  .here { min-height: 42px; padding: 10px 14px; border-radius: 8px; background: var(--ink-raised); }
  .title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .here .title { white-space: nowrap; }
  small { font-size: 14px; opacity: 0.76; }
  .away { min-width: 42px; padding: 0; font-size: 20px; text-align: center; opacity: 0.7; }
  .away:hover { opacity: 1; }
</style>

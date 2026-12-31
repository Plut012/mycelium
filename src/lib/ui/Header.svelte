<script lang="ts">
  import { tidy } from '$lib/rack/placing.js';
  import { saves } from '$lib/rack/saves.svelte.js';
  import { shareRack } from '$lib/rack/sharing.js';
  import { audioState, rackName, setRackTheme, toggleAudio } from '$lib/store/rack.svelte.js';
  import { activeTheme } from '$lib/store/theme.js';
  import { themes } from '$lib/themes/index.js';

  type Props = {
    showCables: boolean;
    browserOpen: boolean;
  };

  let { showCables = $bindable(), browserOpen = $bindable() }: Props = $props();

  // On narrow screens the controls fold into a menu
  let menuOpen = $state(false);

  const audioOn = $derived(audioState.value === 'running');
  const audioLabel = $derived(
    audioOn ? 'Audio On' : audioState.value === 'uninitialized' ? 'Audio Off' : 'Paused'
  );

  /** Do something, and close the menu if it was chosen there. */
  function choose(action: () => void) {
    action();
    menuOpen = false;
  }

  function closeIfOutside(e: MouseEvent) {
    if (!(e.target as Element).closest('.mobile-menu, .header-hamburger')) menuOpen = false;
  }
</script>

<svelte:window onclick={closeIfOutside} />

{#snippet audioButton()}
  <button class="header-btn audio-btn" class:audio-on={audioOn} onclick={toggleAudio} title="Toggle audio engine">
    <span class="btn-led" class:led-on={audioOn}></span>
    {audioLabel}
  </button>
{/snippet}

{#snippet controls()}
  <button class="header-btn" class:active={showCables} onclick={() => { showCables = !showCables; }} title="Toggle patch cables">
    Cables {showCables ? 'On' : 'Off'}
  </button>
  <button class="header-btn" class:active={browserOpen} onclick={() => choose(() => { browserOpen = !browserOpen; })} title="Toggle module browser">
    Modules
  </button>
  <button class="header-btn" onclick={() => choose(tidy)} title="Arrange modules so signal reads left to right">Tidy</button>
  <button class="header-btn" onclick={() => choose(() => saves.startNew())} title="Start an empty rack">New</button>
  <button class="header-btn" onclick={() => choose(() => saves.open('save'))} title="Save rack">Save</button>
  <button class="header-btn" onclick={() => choose(() => saves.open('load'))} title="Load rack">Load</button>
  <button class="header-btn" onclick={() => choose(() => shareRack())} title="Share rack as URL">Share</button>
  <select
    class="theme-select"
    value={$activeTheme.id}
    onchange={(e) => { const id = e.currentTarget.value; choose(() => setRackTheme(id)); }}
    title="Select theme"
  >
    {#each themes as theme (theme.id)}
      <option value={theme.id}>{theme.name}</option>
    {/each}
  </select>
{/snippet}

<header class="header">
  <div class="header-brand">
    <span class="brand-name">Mycelium</span>
    <span class="rack-name" title={rackName.value}>{rackName.value}</span>
  </div>

  <div class="header-controls-mobile">
    {@render audioButton()}
    <button class="header-btn header-hamburger" onclick={() => { menuOpen = !menuOpen; }} title="Menu">&#9776;</button>
  </div>

  <div class="header-controls header-controls-desktop">
    {@render audioButton()}
    {@render controls()}
  </div>

  {#if menuOpen}
    <div class="mobile-menu">
      {@render controls()}
    </div>
  {/if}
</header>

<style>
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 16px;
    background: rgba(0, 0, 0, 0.6);
    border-bottom: 1px solid rgba(90, 74, 58, 0.4);
    flex-shrink: 0;
    z-index: 10;
    gap: 12px;
    position: relative;
  }
  .header-brand { display: flex; align-items: baseline; gap: 12px; min-width: 0; }
  .brand-name {
    font-size: 18px; font-weight: 600;
    color: var(--module-title-color, #c8b89a);
    letter-spacing: 0.12em; text-transform: uppercase;
  }
  .rack-name {
    font-size: 12px; color: var(--label-color, #a89880);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }

  .header-controls { display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; }
  .header-controls-mobile { display: none; align-items: center; gap: 8px; }
  .header-hamburger { font-size: 16px; padding: 4px 10px; }

  .mobile-menu {
    position: absolute;
    top: 100%;
    right: 0;
    background: rgba(0, 0, 0, 0.95);
    border: 1px solid rgba(90, 74, 58, 0.4);
    border-top: none;
    border-radius: 0 0 6px 6px;
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    z-index: 50;
    min-width: 180px;
  }
  .mobile-menu > * { width: 100%; justify-content: flex-start; }

  /* The full row of controls needs this much to leave room for the rack's name */
  @media (max-width: 1100px) {
    .header-controls-desktop { display: none; }
    .header-controls-mobile { display: flex; }
  }

  .header-btn {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 11px; color: var(--label-color, #a89880);
    background: rgba(26, 18, 16, 0.8);
    border: 1px solid var(--port-stroke, #5a4a3a);
    border-radius: 3px; padding: 4px 10px; cursor: pointer;
    text-transform: uppercase; letter-spacing: 0.08em;
    display: flex; align-items: center; gap: 6px;
    transition: border-color 0.12s, color 0.12s; white-space: nowrap;
  }
  .header-btn:hover { border-color: var(--port-glow, #7fba5c); color: var(--module-title-color, #c8b89a); }
  .header-btn.active {
    border-color: var(--knob-indicator, #7fba5c);
    color: var(--knob-indicator, #7fba5c);
    background: rgba(127, 186, 92, 0.08);
  }
  .audio-btn.audio-on { border-color: var(--knob-indicator, #7fba5c); color: var(--knob-indicator, #7fba5c); }

  .btn-led {
    width: 6px; height: 6px; border-radius: 50%;
    background: var(--port-stroke, #5a4a3a);
    transition: background 0.15s, box-shadow 0.15s;
  }
  .btn-led.led-on { background: var(--port-glow, #7fba5c); box-shadow: 0 0 5px var(--port-glow, #7fba5c); }

  .theme-select {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 11px; color: var(--label-color, #a89880);
    background: rgba(26, 18, 16, 0.8);
    border: 1px solid var(--port-stroke, #5a4a3a);
    border-radius: 3px; padding: 4px 8px; cursor: pointer;
    text-transform: uppercase; letter-spacing: 0.06em; outline: none;
  }
  .theme-select:focus { border-color: var(--port-glow, #7fba5c); }
  .theme-select option { background: #1a1210; }
</style>

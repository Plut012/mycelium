<script lang="ts">
  import { tick } from 'svelte';
  import type { Drawer } from '$lib/engine/Module.js';
  import { drawerIds, drawerNames, drawers, machinesIn } from '$lib/rack/drawers.svelte.js';
  import { FEEL } from '$lib/rack/motion.js';
  import { moving } from '$lib/rack/moving.svelte.js';
  import { DRAWER_SCALE } from './device.js';
  import { drawerGestures } from './gestures.js';
  import { knock, Moving } from './machine/moving.svelte.js';
  import { patching } from '$lib/rack/patching.svelte.js';
  import StillMachine from './StillMachine.svelte';

  const PAINT: Record<Drawer, string> = {
    play: '#f09bbd', voices: '#7b3a68', shape: '#36a898', dirt: '#e37a3a', space: '#3f49ae', movement: '#9aa53c', listen: '#e9a92b',
  };

  let inside: HTMLElement | undefined = $state();
  let height = $state(0);
  $effect(() => { drawers.reach = height; });

  // The one that's out, or was last, so it has something in it as it closes
  const showing = $derived(moving.drawer);
  let last = $state<Drawer | null>(null);
  const out = new Moving(() => 0, FEEL.drawer); // 1 is pulled right out
  $effect(() => {
    if (showing && showing !== last) {
      if (last && out.at > 0.4) out.place(0.4); // one goes in as the next comes out
      last = showing;
    }
    out.send(showing ? 1 : 0);
  });
  let was = false;
  $effect(() => {
    if (!!showing !== was) knock(20);
    was = !!showing;
  });
  const full = $derived(!!last && (showing !== null || out.at > 0.001 || !!moving.current));

  /** The machine on its way back in. */
  const returning = $derived(moving.current?.away && moving.current.moduleId ? moving.current.manifest.id : null);

  $effect(() => {
    const list = returning && inside?.querySelector('ul');
    const place = list && list.querySelector<HTMLElement>('.returning');
    if (place) list.scrollTo({ left: place.offsetLeft - (list.clientWidth - place.offsetWidth) / 2 });
  });

  async function open(drawer: Drawer, byKey: boolean) {
    drawers.toggle(drawer);
    await tick();
    if (byKey && drawers.open) inside?.querySelector('button')?.focus();
  }
  async function hang(type: string) {
    const id = moving.hang(type);
    await tick();
    document.querySelector<HTMLElement>(`[data-module-id="${id}"]`)?.focus({ preventScroll: true });
  }
</script>

<!-- Where machines are when they aren't on the wall. -->
<nav class="drawers" class:unplugging={patching.atDrawers} aria-label="Machines" use:drawerGestures>
  <div class="fronts">
    {#each drawerIds as id (id)}
      <button
        class="front"
        class:out={showing === id}
        style:--paint={PAINT[id]}
        aria-expanded={showing === id}
        onclick={(e) => open(id, e.detail === 0)}
      >
        <span class="label">{drawerNames[id]}</span>
        <i class="pull"></i>
      </button>
    {/each}
  </div>

  <div class="well" style:height="{height}px" inert={!showing}>
    {#if full && last}
      <div class="inside" style:--paint={PAINT[last]} style:transform="translateY({(1 - out.at) * 100}%)" bind:clientHeight={height} bind:this={inside}>
        {#key last}
          <ul>
            {#each machinesIn(last) as { id, name, description } (id)}
              <li class:returning={returning === id}>
                <!-- A press is answered by the gestures, as it may be the start of a drag -->
                <button title={description} onclick={(e) => { if (e.detail === 0) hang(id); }}>
                  <span class="machine" data-machine={id} data-scale={DRAWER_SCALE.current}><StillMachine type={id} scale={DRAWER_SCALE.current} /></span>
                  {name}
                </button>
              </li>
            {/each}
          </ul>
        {/key}
      </div>
    {/if}
  </div>
</nav>

<style>
  .drawers { position: relative; z-index: 20; flex-shrink: 0; background: #17142b; padding-bottom: env(safe-area-inset-bottom); }

  /* ── The fronts: paint, a card in a brass holder, and a cup to pull ── */
  .fronts { position: relative; z-index: 2; display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px; padding: 5px 5px 6px; background: #17142b; }
  .front {
    position: relative; display: grid; justify-items: center; align-content: center; gap: 5px; height: 62px; padding: 0; border: 0; border-radius: 6px; cursor: pointer; outline: none; touch-action: manipulation;
    background:
      linear-gradient(104deg, rgb(255 246 220 / 0.2) 0 30%, transparent 30.4%),
      var(--paint);
    box-shadow: inset 2px 2px 0 rgb(255 250 230 / 0.42), inset -2px -3px 0 rgb(23 20 43 / 0.34);
    transition: transform 0.16s cubic-bezier(0.3, 1.5, 0.6, 1), filter 0.16s;
  }
  .front:hover { filter: brightness(1.07); }
  .front:focus-visible { box-shadow: 0 0 0 3px var(--accent); z-index: 1; }
  .out { transform: translateY(3px); filter: brightness(1.1); }
  .label {
    min-width: 92px; padding: 0 9px; border: 2px solid #17142b; border-radius: 3px; background: #fff4d6; color: #17142b;
    font: 600 14px/21px 'Jost Variable', sans-serif; letter-spacing: 0.1em; text-transform: uppercase;
    box-shadow: 0 0 0 2.5px #d9a94f, 0 0 0 4.5px #17142b;
  }
  .pull {
    width: 46px; height: 15px; border: 2px solid #17142b; border-radius: 4px 4px 23px 23px;
    background: linear-gradient(#84591f, #d9a94f 34%, #fff3c4 46%, #d9a94f 62%, #94662a);
    box-shadow: 4px 5px 0 rgb(18 14 52 / 0.4);
    transition: transform 0.16s;
  }
  .out .pull { transform: translateY(2px); }
  /* A cable carried here comes unplugged, whichever drawer it's over */
  .unplugging .front { transform: translateY(3px); filter: brightness(1.12); }

  /* ── Inside one: you look down into it as it slides out over the wall ── */
  .well { position: absolute; z-index: 1; left: 0; right: 0; bottom: 100%; display: flex; justify-content: center; overflow: hidden; pointer-events: none; }
  .inside {
    align-self: flex-end; max-width: 100%; height: fit-content; padding: 9px 9px 0; pointer-events: auto;
    border: 2px solid #17142b; border-bottom: 0; border-radius: 12px 12px 0 0;
    background: linear-gradient(104deg, rgb(255 246 220 / 0.2) 0 22%, transparent 22.2%), var(--paint);
  }
  ul {
    display: flex; align-items: flex-end; gap: 6px; margin: 0; padding: 20px 22px 12px; overflow-x: auto; list-style: none; touch-action: pan-x; scrollbar-width: none; overscroll-behavior: contain;
    border: 2px solid #17142b; border-bottom: 0; border-radius: 6px 6px 0 0;
    background: #221e3a;
    box-shadow: inset 10px 14px 0 rgb(8 6 24 / 0.5);
  }
  li { position: relative; flex: none; }
  li button {
    display: grid; justify-items: center; gap: 9px; padding: 6px 9px 4px; border: 0; border-radius: 9px; background: none; color: #f7e0b0; cursor: grab;
    font: 600 15px/1.2 'Jost Variable', sans-serif; outline: none; touch-action: pan-x; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
  }
  .machine { display: block; border-radius: 6px; filter: drop-shadow(5px 7px 0 rgb(6 4 20 / 0.6)); transition: transform 0.14s; }
  li button:hover .machine { transform: translate(-1px, -5px); }
  li button:focus-visible { box-shadow: 0 0 0 3px var(--accent); }
  /* Its place is empty, and waiting for it */
  .returning .machine { opacity: 0.22; }
  .returning::before { content: ''; position: absolute; inset: 0 2px 26px; border: 3px dashed var(--accent); border-radius: 9px; }

  @media (max-width: 1000px) { .label { min-width: 0; letter-spacing: 0.04em; font-size: 13px; } }
  @media (max-width: 640px) {
    /* A chest of two rows, so each front is wide enough for a thumb */
    .fronts { grid-template-columns: repeat(12, 1fr); }
    .front { grid-column: span 3; height: 46px; gap: 3px; }
    .front:nth-child(n + 5) { grid-column: span 4; }
    .label { font-size: 12.5px; line-height: 17px; box-shadow: 0 0 0 2px #d9a94f, 0 0 0 3.5px #17142b; }
    .pull { width: 34px; height: 11px; }
    ul { padding: 16px 12px 8px; }
  }
  @media (max-height: 520px) {
    .front { grid-column: auto; height: 42px; gap: 3px; }
    .fronts { grid-template-columns: repeat(7, 1fr); padding-block: 3px 4px; }
    .label { font-size: 12.5px; line-height: 15px; box-shadow: 0 0 0 2px #d9a94f, 0 0 0 3.5px #17142b; }
    .pull { width: 32px; height: 10px; }
    ul { padding: 12px 14px 6px; }
  }
  @media (prefers-reduced-motion: reduce) { .front, .pull, .machine { transition: none; } }
</style>

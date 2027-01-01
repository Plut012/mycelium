<script lang="ts">
  import { tick } from 'svelte';
  import { CELL } from '$lib/rack/grid.js';
  import { patching } from '$lib/rack/patching.svelte.js';
  import { view } from '$lib/rack/view.svelte.js';
  import { moduleRegistry } from '$lib/modules/registry.js';
  import Canvas from './Canvas.svelte';
  import PatchCable from './PatchCable.svelte';
  import StillMachine from './StillMachine.svelte';

  // The machines that fit the cable someone just let go of, where they let go of it
  const FIRST = 4;
  let room = $state({ w: innerWidth, h: innerHeight });
  const roomy = $derived(room.w > 760 && room.h > 560);
  const PICTURE = $derived(roomy ? { w: 92, h: 84 } : { w: 70, h: 64 });

  const tray = $derived(patching.tray);
  const machines = $derived((tray?.types ?? []).map((id) => {
    const { name, description, gridWidth = 3, gridHeight = 4 } = moduleRegistry.get(id)!.manifest;
    return { id, name, description, scale: Math.min(PICTURE.w / (gridWidth * CELL), PICTURE.h / (gridHeight * CELL)) };
  }));
  const end = $derived(tray?.port && patching.positionOf(tray.port));

  let box: HTMLElement | undefined = $state();
  let width = $state(0);
  let height = $state(0);
  const at = $derived.by(() => {
    if (!tray) return { x: 0, y: 0 };
    const p = view.fromRack(tray.at);
    const keep = (v: number, size: number, max: number) => Math.max(8, Math.min(max - size - 8, v));
    return { x: keep(p.x - 26, width, room.w), y: keep(p.y + 12, height, view.height) };
  });

  // Each picture is a real machine, so they're put in a few at a time
  let drawn = $state(0);
  $effect(() => {
    if (!tray) return;
    drawn = FIRST;
    let frame = requestAnimationFrame(function more() {
      drawn += 2;
      if (drawn < machines.length) frame = requestAnimationFrame(more);
    });
    return () => cancelAnimationFrame(frame);
  });

  $effect(() => {
    if (!tray || !box) return;
    const before = document.activeElement as HTMLElement | null;
    box.querySelector('button')?.focus({ preventScroll: true });
    return () => { if (document.activeElement === document.body) before?.focus?.({ preventScroll: true }); };
  });

  async function choose(type: string) {
    const id = patching.choose(type);
    await tick();
    document.querySelector<HTMLElement>(`[data-module-id="${id}"]`)?.focus({ preventScroll: true });
  }
</script>

<svelte:window bind:innerWidth={room.w} bind:innerHeight={room.h} />

{#if tray}
  <div class="layer">
    {#if end}
      <Canvas>
        <PatchCable
          from={tray.port && patching.leaves(tray.port) ? end : tray.at}
          to={tray.port && patching.leaves(tray.port) ? tray.at : end}
          colour="var(--cable-{tray.colour})"
        />
      </Canvas>
    {/if}
    <div class="tray" role="dialog" aria-label="Machines that fit" style:left="{at.x}px" style:top="{at.y}px" bind:this={box} bind:clientWidth={width} bind:clientHeight={height}>
      <ul style:--columns={Math.min(machines.length, roomy ? 6 : 4)} style:--wide="{PICTURE.w + 16}px">
        {#each machines as { id, name, description, scale }, i (id)}
          <li>
            <button title={description} onclick={() => choose(id)}>
              <span class="picture" style:width="{PICTURE.w}px" style:height="{PICTURE.h}px">{#if i < drawn}<StillMachine type={id} {scale} />{/if}</span>
              {name}
            </button>
          </li>
        {/each}
      </ul>
    </div>
  </div>
{/if}

<style>
  .layer { position: absolute; inset: 0; z-index: 30; pointer-events: none; }
  .tray {
    position: absolute; width: max-content; max-width: calc(100vw - 16px); padding: 7px; pointer-events: auto;
    border: 2px solid #17142b; border-radius: 13px;
    background: linear-gradient(128deg, #fff3c4, #d9a94f 18%, #b98539 52%, #f8dd95 70%, #94662a);
    box-shadow: 12px 16px 0 rgb(var(--board-shadow) / 0.5);
    animation: arrive 0.2s cubic-bezier(0.3, 1.4, 0.6, 1);
    transform-origin: 26px 0;
  }
  @keyframes arrive { from { transform: scale(0.72); opacity: 0; } }
  ul {
    display: grid; grid-template-columns: repeat(var(--columns), auto); gap: 4px; max-height: 62vh; margin: 0; padding: 10px; overflow-y: auto; list-style: none;
    border: 2px solid #17142b; border-radius: 7px; background: #221e3a; scrollbar-width: thin; scrollbar-color: #d9a94f transparent; overscroll-behavior: contain;
  }
  button {
    display: grid; justify-items: center; gap: 7px; width: var(--wide); padding: 8px 0 5px; border: 0; border-radius: 8px; background: none; color: #f7e0b0; cursor: pointer;
    font: 600 14px/1.2 'Jost Variable', sans-serif; white-space: nowrap; outline: none; touch-action: manipulation;
  }
  button:hover { background: #363058; }
  button:focus-visible { box-shadow: 0 0 0 3px var(--accent); }
  .picture { display: grid; place-items: center; filter: drop-shadow(4px 5px 0 rgb(6 4 20 / 0.6)); }
  @media (max-width: 760px) {
    .tray { padding: 5px; }
    ul { gap: 2px 0; padding: 5px 3px; }
    button { font-size: 12.5px; }
  }
  @media (prefers-reduced-motion: reduce) { .tray { animation: none; } }
</style>

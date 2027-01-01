<script lang="ts">
  import type { ModuleInstance } from '$lib/engine/Rack.js';
  import { moduleRegistry } from '$lib/modules/registry.js';
  import { CELL } from '$lib/rack/grid.js';
  import { FEEL } from '$lib/rack/motion.js';
  import { moving } from '$lib/rack/moving.svelte.js';
  import { patching } from '$lib/rack/patching.svelte.js';
  import { view } from '$lib/rack/view.svelte.js';
  import { audioState, getPlugs, removeModule, switchMains } from '$lib/store/rack.svelte.js';
  import { moduleDrag } from './gestures.js';
  import { knock, Moving } from './machine/moving.svelte.js';

  type Props = { instance: ModuleInstance };

  let { instance }: Props = $props();

  const Panel = $derived(moduleRegistry.get(instance.type)!.component);
  const at = $derived(moving.positionOf(instance));
  const lifted = $derived(moving.current?.moduleId === instance.id);
  const plugs = $derived(new Map(
    [...getPlugs(instance.id)].map(([port, colour]) => [port, `var(--cable-${colour})`]),
  ));

  // In the hand it goes exactly where the hand does. Let go, and it's drawn onto its pegs.
  const x = new Moving(() => instance.position.x, FEEL.machine);
  const y = new Moving(() => instance.position.y, FEEL.machine);
  $effect(() => {
    if (lifted) {
      x.place(at.x);
      y.place(at.y);
    } else {
      x.send(at.x);
      y.send(at.y);
    }
  });

  let was = false;
  $effect(() => {
    if (lifted !== was) knock(lifted ? 18 : 26);
    was = lifted;
  });
</script>

<!-- One machine on the wall: its front, its shadow, and a way to take it down. -->
<div
  class="module-wrapper"
  class:lifted
  class:far={view.far}
  style:left="{x.at * CELL}px"
  style:top="{y.at * CELL}px"
  style:width="{instance.size.w * CELL}px"
  style:height="{instance.size.h * CELL}px"
  data-module-id={instance.id}
  use:moduleDrag={instance.id}
>
  <i class="shadow"></i>
  <div class="body">
    <Panel
      engine={instance.engine}
      moduleId={instance.id}
      powered={audioState.value === 'running'}
      wake={() => void switchMains(true)}
      {plugs}
      onPortConnect={(portId: string) => patching.pressPort({ moduleId: instance.id, portId })}
    />
  </div>
  <button
    class="module-remove"
    title="Remove {instance.manifest.name}"
    aria-label="Remove {instance.manifest.name}"
    onclick={() => removeModule(instance.id)}
  >&times;</button>
</div>

<style>
  .module-wrapper {
    position: absolute;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .module-wrapper :global([data-drag-handle]) { cursor: grab; }
  /* Shadows lie on the wall, so they never fall over a neighbour's front */
  .shadow { position: absolute; inset: 2px; z-index: 0; border-radius: 16px; background: rgb(var(--board-shadow) / 0.5); transform: translate(14px, 18px); transition: transform 0.14s, opacity 0.14s; }
  .body { position: relative; z-index: 1; width: 100%; height: 100%; transition: transform 0.14s; }

  .lifted { z-index: 100; }
  .lifted :global([data-drag-handle]) { cursor: grabbing; }
  .lifted .shadow { transform: translate(34px, 46px); opacity: 0.62; }
  .lifted .body { transform: translate(-5px, -7px) scale(1.012); }

  /* From across the room a machine can be moved, patched and come closer to. A tap
     meant for that shouldn't land on a knob. */
  .far .body :global(:is(button, [role='slider'], [role='switch'], [role='application'], [data-control]):not([data-port-jack])) { pointer-events: none; }

  /* Full-screen play views cover the cables too, where the browser has no real full screen */
  .module-wrapper:has(:global([data-play-view])) { z-index: 120; }
  .module-wrapper:has(:global([data-play-view])) .body { transform: none; }

  /* Keeps its size on screen at any zoom. It can't be pressed until it shows. */
  .module-remove {
    position: absolute; z-index: 2; top: -8px; right: -8px;
    width: 30px; height: 30px; padding: 0;
    display: grid; place-items: center;
    border-radius: 50%; border: 2px solid var(--paper); background: var(--ink); color: var(--paper);
    font: 600 20px/1 'Jost Variable', sans-serif; cursor: pointer;
    transform: scale(max(1, calc(1 / var(--rack-zoom, 1)))); transform-origin: 70% 30%;
    opacity: 0; pointer-events: none; transition: opacity 0.15s;
  }
  .module-wrapper:hover .module-remove { opacity: 1; pointer-events: auto; }
  .module-remove:focus-visible { opacity: 1; outline: 3px solid var(--accent); }
  .module-remove:hover { background: #a3262b; }
  .lifted .module-remove { opacity: 0 !important; }

  @media (prefers-reduced-motion: reduce) { .shadow, .body { transition: none; } }
</style>

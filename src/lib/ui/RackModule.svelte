<script lang="ts">
  import type { ModuleInstance } from '$lib/engine/Rack.js';
  import { moduleRegistry } from '$lib/modules/registry.js';
  import { CELL } from '$lib/rack/grid.js';
  import { FEEL } from '$lib/rack/motion.js';
  import { moving } from '$lib/rack/moving.svelte.js';
  import { patching } from '$lib/rack/patching.svelte.js';
  import { view } from '$lib/rack/view.svelte.js';
  import { audioState, getPlugs, switchMains } from '$lib/store/rack.svelte.js';
  import { DRAWER_SCALE } from './device.js';
  import { knock, Moving } from './machine/moving.svelte.js';

  type Props = { instance: ModuleInstance };

  let { instance }: Props = $props();

  const Panel = $derived(moduleRegistry.get(instance.type)!.component);
  const move = $derived(moving.current?.moduleId === instance.id ? moving.current : null);
  const plugs = $derived(new Map(
    [...getPlugs(instance.id)].map(([port, colour]) => [port, `var(--cable-${colour})`]),
  ));

  // In the hand it goes exactly where the hand does. Let go, and it's drawn onto its pegs.
  // svelte-ignore state_referenced_locally
  const start = moving.droppedFrom(instance.id) ?? instance.position;
  const x = new Moving(() => start.x, FEEL.machine);
  const y = new Moving(() => start.y, FEEL.machine);
  $effect(() => {
    if (move) {
      x.place(move.hand.x);
      y.place(move.hand.y);
    } else {
      x.send(instance.position.x);
      y.send(instance.position.y);
    }
  });

  // At the drawers it's as small as what's in them. The hand draws it there, over this one.
  const size = new Moving(() => 1, FEEL.machine);
  $effect(() => size.send(move?.away ? DRAWER_SCALE.current / view.zoom : 1));
  let hold = $state.raw({ x: 0, y: 0 });
  $effect(() => { if (move) hold = move.hold; });

  const lifted = $derived(!!move);
  let was = false;
  $effect(() => {
    if (lifted !== was) knock(lifted ? 18 : 26);
    was = lifted;
  });
</script>

<!-- One machine on the wall: its front and its shadow. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  class="module-wrapper"
  class:lifted
  class:far={view.far}
  role="group"
  tabindex="0"
  aria-label={instance.manifest.name}
  {...{ 'aria-description': 'Arrows move it. Delete puts it away.' }}
  style:left="{x.at * CELL}px"
  style:top="{y.at * CELL}px"
  style:width="{instance.size.w * CELL}px"
  style:height="{instance.size.h * CELL}px"
  style:transform={size.at === 1 ? undefined : `scale(${size.at})`}
  style:transform-origin="{hold.x * CELL}px {hold.y * CELL}px"
  data-module-id={instance.id}
>
  <i class="shadow"></i>
  <div class="body">
    <Panel
      engine={instance.engine}
      moduleId={instance.id}
      powered={audioState.value === 'running'}
      wake={() => void switchMains(true)}
      {plugs}
      answer={(portId: string) => patching.answer({ moduleId: instance.id, portId })}
    />
  </div>
</div>

<style>
  .module-wrapper {
    position: absolute;
    outline: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .module-wrapper :global([data-drag-handle]) { cursor: grab; }
  /* Shadows lie on the wall, so they never fall over a neighbour's front */
  .shadow { position: absolute; inset: 2px; z-index: 0; border-radius: 16px; background: rgb(var(--board-shadow) / 0.5); transform: translate(14px, 18px); transition: transform 0.14s, opacity 0.14s; }
  .body { position: relative; z-index: 1; width: 100%; height: 100%; border-radius: 18px; transition: transform 0.14s; }
  .module-wrapper:focus-visible .body { outline: calc(3px / var(--rack-zoom, 1)) solid var(--accent); outline-offset: calc(3px / var(--rack-zoom, 1)); }

  .lifted { z-index: 100; }
  .lifted .shadow { transform: translate(34px, 46px); opacity: 0.62; }
  .lifted .body { transform: translate(-5px, -7px) scale(1.012); }

  /* From across the room a machine can be moved, patched and come closer to. A tap
     meant for that shouldn't land on a knob. */
  .far .body :global(:is(button, [role='slider'], [role='switch'], [role='application'], [data-control]):not([data-port-jack])) { pointer-events: none; }

  /* Full-screen play views cover the cables too, where the browser has no real full screen */
  .module-wrapper:has(:global([data-play-view])) { z-index: 120; }
  .module-wrapper:has(:global([data-play-view])) .body { transform: none; }

  @media (prefers-reduced-motion: reduce) { .shadow, .body { transition: none; } }
</style>

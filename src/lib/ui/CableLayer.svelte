<script lang="ts">
  import { crosses } from '$lib/rack/cable.js';
  import { CELL } from '$lib/rack/grid.js';
  import { hands } from '$lib/rack/hands.svelte.js';
  import { nameOf } from '$lib/rack/joining.js';
  import { moving } from '$lib/rack/moving.svelte.js';
  import { patching } from '$lib/rack/patching.svelte.js';
  import { connections } from '$lib/store/rack.svelte.js';
  import FallingCable from './FallingCable.svelte';
  import PatchCable from './PatchCable.svelte';

  type Props = {
    /** The element holding the machines. Its top left is the rack's origin. */
    canvas: HTMLElement | undefined;
  };
  let { canvas }: Props = $props();

  // A machine in the hand takes its cables off their pegs, and one over a cable has it drawn through it
  const lifted = $derived(moving.current?.moduleId);
  const spliced = $derived(moving.current?.into?.cable);
  const cables = $derived(connections.value.flatMap((c) => {
    const hung = patching.cables.find((h) => h.id === c.id);
    if (!hung || c.id === spliced) return [];
    const loose = c.from.moduleId === lifted || c.to.moduleId === lifted;
    return [{ ...hung, over: loose ? undefined : hung.over, label: `${nameOf(c.from)} to ${nameOf(c.to)}`, pegs: loose ? [] : c.pegs ?? [] }];
  }));

  /** The holes with a peg in them. */
  const pegs = $derived([...new Map(cables.flatMap((c) => c.pegs).map((p) => [`${p.x},${p.y}`, p])).values()]);

  // ── Where the jacks are ─────────────────────────────────────────────────────

  function measure(el: HTMLElement) {
    const origin = el.getBoundingClientRect();
    const scale = origin.width / el.offsetWidth || 1;
    for (const jack of el.querySelectorAll<HTMLElement>('[data-port-jack]')) {
      const { moduleId, portId } = jack.dataset;
      const box = jack.getBoundingClientRect();
      if (!moduleId || !portId || !box.width) continue;
      patching.setPortPosition({ moduleId, portId }, {
        x: (box.left + box.width / 2 - origin.left) / scale,
        y: (box.top + box.height / 2 - origin.top) / scale,
      });
    }
  }

  // Fronts can redraw or resize whenever they like, so rather than guess when jacks
  // move, measure again on the next frame after anything on the wall changes.
  $effect(() => {
    const el = canvas;
    if (!el) return;

    let frame = 0;
    const remeasure = () => {
      frame ||= requestAnimationFrame(() => { frame = 0; measure(el); });
    };
    const observer = new MutationObserver(remeasure);
    observer.observe(el, {
      subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: ['class', 'style', 'width', 'height', 'hidden'],
    });
    document.fonts.addEventListener('loadingdone', remeasure);
    remeasure();

    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', remeasure);
      cancelAnimationFrame(frame);
    };
  });
</script>

{#if patching.shown}
  {#each cables as { id, colour, from, to, over, label } (id)}
    <PatchCable
      {id} {from} {to} {over} {label}
      colour="var(--cable-{colour})"
      lit={patching.under === id}
      faded={hands.areas.some((area) => crosses({ from, to, over }, area))}
    />
  {/each}

  {#each pegs as { x, y } (`${x},${y}`)}
    <i class="peg" style:left="{x * CELL}px" style:top="{y * CELL}px"></i>
  {/each}

  {#each patching.falling as cable (cable.id)}
    <FallingCable span={cable} colour="var(--cable-{cable.colour})" onLanded={() => patching.landed(cable.id)} />
  {/each}
{/if}

<style>
  /* Steel, pushed into one of the board's own holes, with cables lying on it */
  .peg {
    position: absolute; z-index: 101; width: 18px; height: 18px; margin: -9px; border-radius: 50%; border: 2px solid #17142b; pointer-events: none;
    background: radial-gradient(circle at 34% 30%, #fff 0 12%, #c9ccd5 38%, #7d8192);
    box-shadow: 5px 7px 0 rgb(var(--board-shadow) / 0.45);
  }
</style>

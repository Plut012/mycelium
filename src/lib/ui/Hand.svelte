<script lang="ts">
  import { CELL } from '$lib/rack/grid.js';
  import { FEEL } from '$lib/rack/motion.js';
  import { moving } from '$lib/rack/moving.svelte.js';
  import { patching, type Point } from '$lib/rack/patching.svelte.js';
  import { view } from '$lib/rack/view.svelte.js';
  import { connections, modules } from '$lib/store/rack.svelte.js';
  import Canvas from './Canvas.svelte';
  import { DRAWER_SCALE, touchFirst } from './device.js';
  import { knock, Moving } from './machine/moving.svelte.js';
  import PatchCable from './PatchCable.svelte';
  import StillMachine from './StillMachine.svelte';

  // ── A cable ─────────────────────────────────────────────────────────────────

  const held = $derived(patching.held);
  const middle = $derived(!!held?.from && !!held.to);
  /** Where the plug is going: to the hand, or home into the jack that caught it. */
  const goal = $derived((patching.caught && patching.positionOf(patching.caught)) ?? patching.hand);

  const plugX = new Moving(() => 0, FEEL.plug);
  const plugY = new Moving(() => 0, FEEL.plug);
  let holding: string | null = null;
  $effect(() => {
    if (!held) { holding = null; return; }
    if (holding !== held.id) {
      holding = held.id;
      // It starts in the jack it came out of, or the one it's from
      const pulled = held.pulled && connections.value.find((c) => c.id === held.id);
      const from = pulled ? (held.from ? pulled.to : pulled.from) : (held.from ?? held.to)!;
      const at = patching.positionOf(from) ?? goal;
      plugX.place(at.x);
      plugY.place(at.y);
      knock(14);
    }
    plugX.send(goal.x);
    plugY.send(goal.y);
  });
  $effect(() => { if (patching.caught) knock(10); });

  const plug = $derived<Point>({ x: plugX.at, y: plugY.at });
  const cable = $derived.by(() => {
    if (!held) return null;
    const from = held.from ? patching.positionOf(held.from) : plug;
    const to = held.to ? patching.positionOf(held.to) : plug;
    return from && to ? { from, to, over: middle ? [patching.hand] : undefined } : null;
  });

  // ── A machine ───────────────────────────────────────────────────────────────

  const move = $derived(moving.current);
  /** One from the wall is drawn there, until it's over the drawers. */
  const drawn = $derived(move && (!move.moduleId || move.away) ? move : null);
  const settings = $derived(move?.moduleId ? modules.value.find((m) => m.id === move.moduleId)?.engine.getParameters() : undefined);
  const size = new Moving(() => 1, FEEL.machine);
  let was: 'none' | 'wall' | 'away' = 'none';
  $effect(() => {
    const now = !move ? 'none' : move.away ? 'away' : 'wall';
    const small = DRAWER_SCALE.current / view.zoom;
    if (now === 'away' && was === 'none') size.place(small);
    else size.send(now === 'away' ? small : 1);
    was = now;
  });

  /** The jacks of the machine in the hand, from its corner in rack pixels. Measured on the one that's drawn. */
  let picture: HTMLElement | undefined = $state();
  function jackOf(portId: string): Point | undefined {
    if (!move) return undefined;
    if (move.moduleId) return patching.positionOf({ moduleId: move.moduleId, portId });
    const box = picture?.getBoundingClientRect();
    const jack = picture?.querySelector(`[data-port-id="${portId}"]`)?.getBoundingClientRect();
    if (!box || !jack) return undefined;
    const scale = box.width / (move.size.w * CELL);
    return {
      x: move.hand.x * CELL + (jack.x + jack.width / 2 - box.x) / scale,
      y: move.hand.y * CELL + (jack.y + jack.height / 2 - box.y) / scale,
    };
  }
  /** The cable it's over, drawn through it as it would be. */
  const through = $derived.by(() => {
    const into = move?.into;
    const split = into && patching.cables.find((c) => c.id === into.cable);
    const [into_, out] = split ? [jackOf(into.in), jackOf(into.out)] : [];
    return split && into_ && out ? [
      { key: 'in', id: split.id, from: split.from, to: into_, colour: split.colour },
      { key: 'out', id: `${split.id} out`, from: out, to: split.to, colour: split.colour },
    ] : [];
  });
  $effect(() => { if (move?.into) knock(10); });

  const saying = $derived(patching.saying || moving.saying);
  const hand = $derived(view.fromRack(move ? { x: (move.hand.x + move.hold.x) * CELL, y: (move.hand.y + move.hold.y) * CELL } : patching.hand));
</script>

<!-- Whatever is in the hand, above everything else, and a tag that says what letting go would do. -->
<div class="hand">
  <Canvas>
    {#if drawn}
      <div
        class="machine"
        class:over-wall={!drawn.away}
        style:left="{drawn.hand.x * CELL}px"
        style:top="{drawn.hand.y * CELL}px"
        style:transform-origin="{drawn.hold.x * CELL}px {drawn.hold.y * CELL}px"
        style:transform="scale({size.at})"
        bind:this={picture}
      >
        {#key drawn.manifest.id}<StillMachine type={drawn.manifest.id} {settings} />{/key}
      </div>
    {/if}
    {#each through as { key, colour, ...span } (key)}
      <PatchCable {...span} colour="var(--cable-{colour})" lit />
    {/each}
    {#if cable && held}
      {#key held.id}<PatchCable id={held.id} {...cable} colour="var(--cable-{held.colour})" />{/key}
    {/if}
  </Canvas>
  {#if saying}
    <span class="tag" class:touch={touchFirst.current} class:left={!touchFirst.current && hand.x > view.middle.x * 2 - 170} style:left="{hand.x}px" style:top="{hand.y}px">{saying}</span>
  {/if}
</div>

<style>
  .hand { position: absolute; inset: 0; z-index: 40; pointer-events: none; }
  .machine { position: absolute; filter: drop-shadow(16px 22px 0 rgb(var(--board-shadow) / 0.4)); }
  /* A paper tag, like the ones on the knobs */
  .tag {
    position: absolute; padding: 3px 11px; border: 2px solid #17142b; border-radius: 6px; background: #fff4d6; color: #17142b;
    font-size: 16px; font-weight: 600; white-space: nowrap; transform: translate(18px, -46px);
  }
  .tag.left { transform: translate(calc(-100% - 18px), -46px); }
  .tag.touch { transform: translate(-50%, -84px); }
</style>

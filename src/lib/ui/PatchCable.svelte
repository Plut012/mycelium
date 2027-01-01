<script lang="ts">
  import { cablePoints, type Span } from '$lib/rack/cable.js';
  import { Swinging } from './swinging.svelte.js';

  type Props = Span & {
    /** Its connection. With one, it swings when its ends move. */
    id?: string;
    colour?: string;
    /** See-through, because a hand is on something beneath it. */
    faded?: boolean;
    /** Lit, because a hand is over it or would use it. */
    lit?: boolean;
    /** What it joins. With this, the keyboard can reach it. */
    label?: string;
  };

  let { id, from, to, over, swing, colour = 'var(--paper)', faded = false, lit = false, label }: Props = $props();

  // svelte-ignore state_referenced_locally
  const slack = id ? new Swinging(id) : null;
  $effect(() => slack?.follow({ from, to, over }));
  $effect(() => () => slack?.stop());

  const points = $derived(
    cablePoints({ from, to, over, swing: swing ?? slack?.swing }).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  );
</script>

<!--
  One woven cable, hanging in front of the machines. The parent must be positioned;
  coordinates are rack coordinates. Cables ignore the pointer so that whatever is
  beneath still works; the wall works out which cable a hand is on. The wide unseen
  line makes one reachable by keyboard and screen reader.
-->
<svg class="patch-cable" class:faded class:lit style:--colour={colour} aria-hidden={label ? undefined : 'true'}>
  {#if label}
    <polyline
      class="reach"
      {points}
      role="button"
      tabindex="0"
      data-cable-id={id}
      aria-label={label}
      {...{ 'aria-description': 'Delete unplugs it. Enter shows what could go in the middle.' }}
    />
  {/if}
  <polyline class="fall" {points} />
  <polyline class="halo" {points} />
  <polyline class="line" {points} />
  <polyline class="cable-body" {points} />
  <polyline class="weave" {points} />
  {#each [from, to] as end}
    <circle cx={end.x} cy={end.y} r="10.5" class="plug" />
    <path d="M{end.x - 5.5} {end.y - 1} A6 6 0 0 1 {end.x + 1} {end.y - 5.6}" class="shine" />
  {/each}
</svg>

<style>
  .patch-cable {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
    z-index: 101;
    transition: opacity 0.16s;
  }
  .faded { opacity: 0.22; }

  polyline { fill: none; stroke-linecap: round; stroke-linejoin: round; }
  .fall { stroke: rgb(var(--board-shadow, 18 14 52) / 0.36); stroke-width: 11; transform: translate(9px, 13px); }
  .halo { stroke: #fff3c9; stroke-width: 20; opacity: 0; transition: opacity 0.1s; }
  .lit .halo, .reach:focus ~ .halo { opacity: 1; }
  .line { stroke: #17142b; stroke-width: 13; }
  .cable-body { stroke: var(--colour); stroke-width: 9; }
  .weave { stroke: rgb(23 20 43 / 0.26); stroke-width: 9; stroke-dasharray: 2 6; stroke-linecap: butt; }
  .plug { fill: var(--colour); stroke: #17142b; stroke-width: 2.5; }
  .shine { fill: none; stroke: rgb(255 255 255 / 0.75); stroke-width: 2.4; stroke-linecap: round; }

  .reach { stroke: transparent; stroke-width: 26px; outline: none; }
  .reach:focus-visible { stroke: var(--accent); }

  @media (prefers-reduced-motion: reduce) { .patch-cable, .halo { transition: none; } }
</style>

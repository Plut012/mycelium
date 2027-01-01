<script lang="ts">
  import { cableMiddle, cablePoints } from '$lib/rack/cable.js';

  type Props = {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    colour?: string;
    /** See-through, because a hand is on something beneath it. */
    faded?: boolean;
    /** What the cable joins, for screen readers. */
    label?: string;
    selected?: boolean;
    onSelect?: () => void;
    onRemove?: () => void;
  };

  let {
    x1, y1, x2, y2,
    colour = 'var(--paper)',
    faded = false,
    label = 'Patch cable',
    selected = false,
    onSelect,
    onRemove,
  }: Props = $props();

  const span = $derived({ from: { x: x1, y: y1 }, to: { x: x2, y: y2 } });
  const points = $derived(
    cablePoints(span).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  );
  const middle = $derived(cableMiddle(span));

  function onkeydown(e: KeyboardEvent) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    onSelect?.();
  }
</script>

<!--
  One woven cable, hanging in front of the machines. The parent must be positioned;
  coordinates are rack coordinates. Cables ignore the pointer so that whatever is
  beneath still works; CableLayer works out which cable was clicked. The wide unseen
  line makes a cable reachable by keyboard and screen reader.
-->
<svg class="patch-cable" class:faded style:--colour={colour} aria-hidden={onSelect ? undefined : 'true'}>
  {#if onSelect}
    <polyline
      class="cable-focus"
      {points}
      role="button"
      tabindex="0"
      aria-label={label}
      aria-pressed={selected}
      onclick={onSelect}
      {onkeydown}
    />
  {/if}
  <polyline class="fall" {points} />
  {#if selected}<polyline class="halo" {points} />{/if}
  <polyline class="line" {points} />
  <polyline class="cable-body" {points} />
  <polyline class="weave" {points} />
  {#each [span.from, span.to] as end}
    <circle cx={end.x} cy={end.y} r="10.5" class="plug" />
    <path d="M{end.x - 5.5} {end.y - 1} A6 6 0 0 1 {end.x + 1} {end.y - 5.6}" class="shine" />
  {/each}
</svg>

{#if selected && onRemove}
  <button
    class="cable-remove"
    title="Unplug cable"
    aria-label="Unplug: {label}"
    style:left="{middle.x}px"
    style:top="{middle.y}px"
    onclick={onRemove}
  >&times;</button>
{/if}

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
  .halo { stroke: #fff; stroke-width: 20; }
  .line { stroke: #17142b; stroke-width: 13; }
  .cable-body { stroke: var(--colour); stroke-width: 9; }
  .weave { stroke: rgb(23 20 43 / 0.26); stroke-width: 9; stroke-dasharray: 2 6; stroke-linecap: butt; }
  .plug { fill: var(--colour); stroke: #17142b; stroke-width: 2.5; }
  .shine { fill: none; stroke: rgb(255 255 255 / 0.75); stroke-width: 2.4; stroke-linecap: round; }

  .cable-focus { stroke: transparent; stroke-width: 24px; outline: none; }
  .cable-focus:focus-visible { stroke: var(--accent); }

  /* Stays the same size on screen at any zoom */
  .cable-remove {
    position: absolute;
    z-index: 102;
    width: 36px;
    height: 36px;
    padding: 0;
    transform: translate(-50%, -50%) scale(calc(1 / var(--rack-zoom, 1)));
    border-radius: 50%;
    border: 2px solid #fff;
    background: #a3262b;
    color: #fff;
    font: 600 22px/1 'Jost Variable', sans-serif;
    cursor: pointer;
  }

  @media (prefers-reduced-motion: reduce) { .patch-cable { transition: none; } }
</style>

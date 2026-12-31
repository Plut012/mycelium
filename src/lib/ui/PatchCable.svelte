<script lang="ts">
  import { cableMiddle, cablePoints, DEFAULT_DROOP } from '$lib/rack/cable.js';

  type Props = {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    signalActive?: boolean;
    /** How far the cable hangs, as a share of its length. */
    droop?: number;
    /** What the cable joins, for screen readers. */
    label?: string;
    selected?: boolean;
    onSelect?: () => void;
    onRemove?: () => void;
  };

  let {
    x1, y1, x2, y2,
    signalActive = false,
    droop = DEFAULT_DROOP,
    label = 'Patch cable',
    selected = false,
    onSelect,
    onRemove,
  }: Props = $props();

  const span = $derived({ from: { x: x1, y: y1 }, to: { x: x2, y: y2 } });
  const points = $derived(
    cablePoints(span, droop).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  );
  const middle = $derived(cableMiddle(span, droop));

  function onkeydown(e: KeyboardEvent) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    onSelect?.();
  }
</script>

<!--
  One cable, drawn over the rack. The parent must be positioned; coordinates are
  rack coordinates. Cables ignore the pointer so that whatever is beneath still
  works; CableLayer works out which cable was clicked. The wide unseen line makes
  a cable reachable by keyboard and screen reader.
-->
<svg class="patch-cable" aria-hidden={onSelect ? undefined : 'true'}>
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
  <polyline class="cable-shadow" {points} />
  {#if signalActive}
    <polyline class="cable-glow" {points} />
  {/if}
  <polyline class="cable-body" class:active={signalActive} class:selected {points} />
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
  }

  polyline {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .cable-shadow {
    stroke: rgba(0, 0, 0, 0.35);
    stroke-width: calc(var(--cable-width, 3px) + 2px);
    transform: translate(1px, 2px);
  }

  .cable-glow {
    stroke: var(--cable-glow, #7fff7f);
    stroke-width: calc(var(--cable-width, 3px) + 6px);
    opacity: 0.2;
  }

  .cable-body {
    stroke: var(--cable-stroke, #4a7a3a);
    stroke-width: var(--cable-width, 3px);
    opacity: var(--cable-opacity, 0.85);
  }

  .cable-body.active {
    stroke: var(--cable-glow, #7fff7f);
    opacity: 1;
  }

  .cable-body.selected {
    stroke: #fff;
    stroke-width: calc(var(--cable-width, 3px) + 2px);
  }

  .cable-focus {
    stroke: transparent;
    stroke-width: 20px;
    outline: none;
  }
  .cable-focus:focus-visible { stroke: rgba(255, 255, 255, 0.25); }

  /* Stays the same size on screen at any zoom */
  .cable-remove {
    position: absolute;
    z-index: 102;
    width: 32px;
    height: 32px;
    padding: 0;
    transform: translate(-50%, -50%) scale(calc(1 / var(--rack-zoom, 1)));
    border-radius: 50%;
    border: 2px solid #fff;
    background: #a03030;
    color: #fff;
    font-size: 20px;
    line-height: 1;
    cursor: pointer;
  }
</style>

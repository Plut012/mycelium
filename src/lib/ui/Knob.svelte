<script lang="ts">
  import { Turn } from '$lib/rack/turning.js';

  type Props = {
    value: number;
    min: number;
    max: number;
    label: string;
    unit?: string;
    onChange: (value: number) => void;
  };

  let { value, min, max, label, unit = '', onChange }: Props = $props();

  const ROTATION_RANGE = 270;
  const ROTATION_MIN = -135;

  const turn = new Turn();
  let isDragging = $state(false);

  const normalised = $derived((value - min) / (max - min));
  const rotation = $derived(ROTATION_MIN + normalised * ROTATION_RANGE);
  const displayValue = $derived(
    Number.isInteger(value) ? String(value) : value.toFixed(2)
  );

  function onpointerdown(e: PointerEvent) {
    e.preventDefault();
    turn.start(e, value);
    isDragging = true;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    // Lets a mouse keep turning past the edge of the screen
    if (e.pointerType === 'mouse') el.requestPointerLock?.();
  }

  function onpointermove(e: PointerEvent) {
    const next = turn.move(e, min, max);
    if (next !== null) onChange(next);
  }

  function onpointerup(e: PointerEvent) {
    if (!turn.end(e)) return;
    isDragging = false;
    if (e.pointerType === 'mouse') document.exitPointerLock?.();
  }

  function ondblclick() {
    onChange((min + max) / 2);
  }
</script>

<div class="knob-wrapper">
  <div
    class="knob"
    class:dragging={isDragging}
    role="slider"
    aria-label={label}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuenow={value}
    tabindex="0"
    onpointerdown={onpointerdown}
    onpointermove={onpointermove}
    onpointerup={onpointerup}
    ondblclick={ondblclick}
    onpointercancel={onpointerup}
  >
    <div
      class="indicator"
      style:transform="rotate({rotation}deg)"
    >
      <div class="dot"></div>
    </div>
    <div class="track-ring"></div>
  </div>
  <div class="knob-value">{displayValue}{unit}</div>
  <div class="knob-label">{label}</div>
</div>

<style>
  .knob-wrapper {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    user-select: none;
  }

  .knob {
    width: var(--knob-size, 48px);
    height: var(--knob-size, 48px);
    border-radius: 50%;
    background: var(--knob-body, radial-gradient(circle, #4a3828, #2a1f1a));
    position: relative;
    cursor: grab;
    box-shadow:
      0 2px 6px rgba(0, 0, 0, 0.5),
      inset 0 1px 0 rgba(255, 255, 255, 0.06);
    touch-action: none;
    outline: none;
  }

  .knob:focus-visible {
    box-shadow:
      0 2px 6px rgba(0, 0, 0, 0.5),
      0 0 0 2px var(--knob-indicator, #7fba5c);
  }

  .knob.dragging { cursor: none; }

  .track-ring {
    position: absolute;
    inset: -3px;
    border-radius: 50%;
    border: 2px solid var(--knob-track, #5a4a3a);
    pointer-events: none;
  }

  .indicator {
    position: absolute;
    inset: 0;
    border-radius: 50%;
  }

  .dot {
    position: absolute;
    top: 15%;
    left: 50%;
    transform: translateX(-50%);
    width: 3px;
    height: 30%;
    border-radius: var(--control-radius, 2px);
    background: var(--knob-indicator, #7fba5c);
    box-shadow: 0 0 4px var(--knob-indicator, #7fba5c);
  }

  .knob-value {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: var(--label-size, 11px);
    color: var(--knob-indicator, #7fba5c);
    min-width: 40px;
    text-align: center;
    line-height: 1;
  }

  .knob-label {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: var(--label-size, 11px);
    color: var(--label-color, #a89880);
    text-align: center;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    line-height: 1;
  }
</style>

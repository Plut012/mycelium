<script lang="ts">
  import { Turn } from '$lib/rack/turning.js';
  import { catchDetent, detents, detentsPassed, FEEL } from '$lib/rack/motion.js';
  import { knock, Moving } from './moving.svelte.js';

  // Takes the same props as Knob, so it can replace it
  type Props = {
    value: number;
    min: number;
    max: number;
    label: string;
    unit?: string;
    onChange: (value: number) => void;
    size?: number;
    metal?: 'brass' | 'steel';
  };
  let { value, min, max, label, unit = '', onChange, size = 76, metal = 'brass' }: Props = $props();

  const SWING = 135; // degrees either side of straight up
  const marks = $derived(detents(min, max));
  const angleOf = (v: number) => ((v - min) / (max - min)) * 2 * SWING - SWING;
  const short = (v: number) => (max - min > 5 ? String(Math.round(v)) : String(+v.toFixed(1)).replace(/^0(?=\.)/, ''));
  const reading = $derived(`${max - min > 5 ? value.toFixed(1) : value.toFixed(2)}${unit}`);

  const turn = new Turn();
  let held = $state(false);
  const pointer = new Moving(() => angleOf(value), FEEL.knob);
  $effect(() => pointer.send(angleOf(value)));

  function set(next: number) {
    const caught = catchDetent(Math.max(min, Math.min(max, next)), marks, (max - min) * 0.014);
    if (caught === value) return;
    if (detentsPassed(caught, marks) !== detentsPassed(value, marks)) knock(4);
    onChange(caught);
  }
  function down(e: PointerEvent) {
    turn.start(e, value);
    held = true;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    if (e.pointerType === 'mouse') el.requestPointerLock?.();
  }
  function move(e: PointerEvent) {
    const next = turn.move(e, min, max);
    if (next !== null) set(next);
  }
  function up(e: PointerEvent) {
    if (!turn.end(e)) return;
    held = false;
    if (e.pointerType === 'mouse') document.exitPointerLock?.();
  }
  function key(e: KeyboardEvent) {
    const way = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (!way) return;
    e.preventDefault();
    set(value + (way * (max - min)) / 20);
  }
  function at(angle: number, r: number) {
    const a = ((angle - 90) * Math.PI) / 180;
    return { x: r * Math.cos(a), y: r * Math.sin(a) };
  }
</script>

<div class="dial {metal}" style:--size="{size}px">
  <div
    class="body"
    role="slider"
    tabindex="0"
    aria-label={label}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuenow={value}
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    onkeydown={key}
  >
    <svg class="scale" viewBox="-70 -70 140 140" aria-hidden="true">
      {#each marks as mark, i}
        {@const a = angleOf(mark)}
        {@const inner = at(a, 45)}
        {@const outer = at(a, i % 5 ? 50 : 53)}
        <line x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} class:long={i % 5 === 0} />
        {#if i % 5 === 0}
          {@const t = at(a, 62)}
          <text x={t.x} y={t.y + 3.6}>{short(mark)}</text>
        {/if}
      {/each}
    </svg>
    <i class="shadow"></i>
    <i class="skirt" style:transform="rotate({pointer.at}deg)"><b></b></i>
    <i class="cap"></i>
    <i class="notch" style:transform="rotate({pointer.at}deg)"></i>
  </div>
  <span class="label">{held ? reading : label}</span>
</div>

<style>
  .dial { width: calc(var(--size) * 1.5); text-align: center; }
  .body {
    position: relative;
    width: 100%;
    aspect-ratio: 1;
    cursor: grab;
    touch-action: none;
    border-radius: 50%;
    outline: none;
  }
  .body:active { cursor: grabbing; }
  .body:focus-visible .scale line { stroke: #ffd257; }
  .scale { position: absolute; z-index: 1; inset: 0; width: 100%; height: 100%; overflow: visible; }
  line { stroke: var(--print); stroke-width: 1.5; stroke-linecap: round; }
  line.long { stroke-width: 2.6; }
  text { fill: var(--print); font-size: 11px; font-weight: 600; text-anchor: middle; }
  .skirt, .cap, .notch { z-index: 2; }
  i { position: absolute; left: 50%; top: 50%; border-radius: 50%; pointer-events: none; }
  .shadow {
    width: calc(var(--size) * 1.3);
    height: var(--size);
    margin: calc(var(--size) / -2) 0 0 calc(var(--size) / -2);
    border-radius: 999px;
    transform-origin: calc(var(--size) / 2) 50%;
    transform: rotate(48deg);
    background: linear-gradient(90deg, rgb(18 14 52 / 0.62) 40%, rgb(18 14 52 / 0.34));
    filter: blur(1.5px);
  }
  /* black bakelite, knurled: this is what turns */
  .skirt {
    width: var(--size);
    height: var(--size);
    margin: calc(var(--size) / -2);
    border: 2px solid #17142b;
    background:
      radial-gradient(circle, #2b2836 0 60%, transparent 60.5%),
      repeating-conic-gradient(#15131f 0 5deg, #4b4759 5deg 9deg);
  }
  .skirt b {
    position: absolute;
    left: calc(50% - 2px);
    top: 1px;
    width: 4px;
    height: 24%;
    border-radius: 2px;
    background: #fff4d6;
  }
  /* turned metal: the light stays put while the knob turns under it */
  .cap {
    width: calc(var(--size) * 0.62);
    height: calc(var(--size) * 0.62);
    margin: calc(var(--size) * -0.31);
    border: 2px solid #17142b;
    box-shadow: inset 1.5px 1.5px 1px rgb(255 255 255 / 0.75), inset -2px -2px 2px rgb(40 20 10 / 0.5);
  }
  .brass .cap {
    background:
      repeating-radial-gradient(circle, rgb(70 40 5 / 0.16) 0 0.6px, transparent 0.6px 2px),
      conic-gradient(from -45deg, #fff3c4, #d9a94f 9%, #94662a 22%, #d3a24b 36%, #f8dd95 50%, #b98539 62%, #84591f 76%, #d9a94f 90%, #fff3c4);
  }
  .steel .cap {
    background:
      repeating-radial-gradient(circle, rgb(20 20 40 / 0.14) 0 0.6px, transparent 0.6px 2px),
      conic-gradient(from -45deg, #fff, #b9bcc8 9%, #777b8c 22%, #bfc2cc 36%, #f4f4f2 50%, #9a9dab 62%, #666a7c 76%, #bcbfca 90%, #fff);
  }
  .notch { width: 0; height: 0; }
  .notch::after {
    content: '';
    position: absolute;
    left: -2px;
    top: calc(var(--size) * -0.27);
    width: 4px;
    height: calc(var(--size) * 0.1);
    border-radius: 2px;
    background: #17142b;
  }
  .label {
    display: block;
    position: relative; /* printed over the shadow */
    margin-top: -2px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    font-variant-numeric: tabular-nums;
  }
</style>

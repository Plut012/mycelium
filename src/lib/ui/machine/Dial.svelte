<script lang="ts">
  import { keyTurn, Turn } from '$lib/rack/turning.js';
  import { FEEL } from '$lib/rack/motion.js';
  import { catchMark, dialMarks, marksPassed, placeOf, printed, valueAt, type Taper } from '$lib/rack/scale.js';
  import { knock, Moving } from './moving.svelte.js';

  type Props = {
    value: number;
    min: number;
    max: number;
    label: string;
    unit?: string;
    /** It clicks from one step to the next, with nothing between. */
    step?: number;
    /** How the range is spread around it. `log` suits pitch and speed. */
    taper?: Taper;
    /** A value in words, such as a note. */
    format?: (value: number) => string;
    /** What is printed beside a mark, if not that. An empty one leaves a short mark. */
    print?: (value: number) => string;
    onChange: (value: number) => void;
    size?: number;
    metal?: 'brass' | 'steel';
  };
  let {
    value, min, max, label, unit = '', step, taper = 'even', format, print = format, onChange, size = 76, metal = 'brass',
  }: Props = $props();

  const SWING = 135; // degrees either side of straight up
  const CATCH = 0.014; // of the whole turn

  const marks = $derived(
    dialMarks(min, max, step, taper).map((m) => {
      const text = m.long ? (print ?? ((v: number) => printed(v, max, taper)))(m.value) : '';
      return { ...m, text, long: !!text };
    }),
  );
  const place = (v: number) => placeOf(v, min, max, taper);
  const angleAt = (at: number) => at * 2 * SWING - SWING;
  const angleOf = (v: number) => angleAt(place(v));
  const plain = (v: number) => (step ? String(v) : taper === 'log' ? String(+v.toPrecision(3)) : v.toFixed(max > 5 ? 1 : 2));
  const reading = $derived(format?.(value) ?? plain(value) + unit);
  const half = $derived(size * 0.75);

  const turn = new Turn();
  let held = $state(false);
  const pointer = new Moving(() => angleOf(value), FEEL.knob);
  $effect(() => pointer.send(angleOf(value)));

  /** Turn it to somewhere between 0 and 1. */
  function set(at: number) {
    const raw = valueAt(at, min, max, taper);
    const next = step
      ? min + Math.round((raw - min) / step) * step
      : catchMark(raw, marks, (mark) => Math.abs(place(mark) - at) <= CATCH);
    // Between two steps it leans with the hand, then clicks over
    if (step && held) pointer.send(angleAt(place(next) + (at - place(next)) * 0.4));
    if (next === value) return;
    if (marksPassed(next, marks) !== marksPassed(value, marks)) knock(step ? 10 : 4);
    onChange(next);
  }
  function down(e: PointerEvent) {
    turn.start(e, place(value));
    held = true;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    if (e.pointerType === 'mouse') el.requestPointerLock?.();
  }
  function move(e: PointerEvent) {
    const next = turn.move(e, 0, 1);
    if (next !== null) set(next);
  }
  function up(e: PointerEvent) {
    if (!turn.end(e)) return;
    held = false;
    pointer.send(angleOf(value));
    if (e.pointerType === 'mouse') document.exitPointerLock?.();
  }
  function key(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const next = keyTurn(e.key, place(value), step ? step / (max - min) : 1 / 20);
    if (next === null) return;
    set(next);
    e.preventDefault();
  }
  function at(angle: number, r: number) {
    const a = ((angle - 90) * Math.PI) / 180;
    return { x: r * Math.cos(a), y: r * Math.sin(a) };
  }
  /** Long words start or end at the mark, so they never run under the knob. */
  const anchor = (text: string, x: number) =>
    text.length < 3 || Math.abs(x) < size * 0.16 ? 'middle' : x < 0 ? 'end' : 'start';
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
    aria-valuetext={reading}
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    onkeydown={key}
  >
    <svg class="scale" viewBox="{-half} {-half} {half * 2} {half * 2}" aria-hidden="true">
      {#each marks as { value: mark, long, text }}
        {@const a = angleOf(mark)}
        {@const inner = at(a, size / 2 + 3)}
        {@const outer = at(a, size / 2 + (long ? 9 : 6.5))}
        <line x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} class:long />
        {#if text}
          {@const t = at(a, size / 2 + (text.length < 3 || Math.abs(a) < 20 ? 18 : 13))}
          <text x={t.x} y={t.y + 4} text-anchor={anchor(text, t.x)}>{text}</text>
        {/if}
      {/each}
    </svg>
    <i class="shadow"></i>
    <i class="skirt" style:transform="rotate({pointer.at}deg)"><b></b></i>
    <i class="cap"></i>
    <i class="notch" style:transform="rotate({pointer.at}deg)"></i>
    <span class="tag" class:held>{reading}</span>
  </div>
  <span class="label">{label}</span>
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
  .body:focus-visible .skirt { outline: 3px solid var(--accent, #ffae2e); outline-offset: 1px; }
  .scale { position: absolute; z-index: 1; inset: 0; width: 100%; height: 100%; overflow: visible; }
  line { stroke: var(--print); stroke-width: 1.5; stroke-linecap: round; }
  line.long { stroke-width: 2.4; }
  text { fill: var(--print); font-size: 12px; font-weight: 600; }
  .skirt, .cap, .notch { z-index: 2; }
  i { position: absolute; left: 50%; top: 50%; border-radius: 50%; pointer-events: none; }
  /* one low sun: it falls to the lower right, whatever the knob does */
  .shadow {
    width: calc(var(--size) * 1.26);
    height: var(--size);
    margin: calc(var(--size) / -2) 0 0 calc(var(--size) / -2);
    border-radius: 999px;
    transform-origin: calc(var(--size) / 2) 50%;
    transform: rotate(48deg);
    /* thin at the far end, where numbers are printed */
    background: linear-gradient(90deg, rgb(18 14 52 / 0.5) 62%, rgb(18 14 52 / 0.13) 80%);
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
    z-index: 1;
    margin-top: -3px;
    font-size: 13px;
    font-weight: 600;
    line-height: 18px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  /* A paper tag above the hand. It keeps its size when the wall is far away. */
  .tag {
    position: absolute;
    z-index: 3;
    left: 50%;
    bottom: 100%;
    padding: 2px 9px;
    border-radius: 5px;
    border: 2px solid #17142b;
    background: #fff4d6;
    color: #17142b;
    font-size: 15px;
    font-weight: 600;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    pointer-events: none;
    visibility: hidden;
    transform-origin: 50% 100%;
    transform: translateX(-50%) scale(max(1, calc(1 / var(--rack-zoom, 1))));
  }
  .tag.held, .body:focus-visible .tag { visibility: visible; }
</style>

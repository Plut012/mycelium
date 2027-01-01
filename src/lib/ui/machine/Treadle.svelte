<script lang="ts">
  import { keyTurn, Turn } from '$lib/rack/turning.js';
  import { FEEL } from '$lib/rack/motion.js';
  import { knock, Moving } from './moving.svelte.js';

  // A rocking plate seen from the side. It stays where the foot leaves it.
  type Props = { value: number; label: string; reading: string; onChange: (value: number) => void };
  let { value, label, reading, onChange }: Props = $props();

  const TILT = 12; // degrees either side of level
  const plate = new Moving(() => value, FEEL.treadle); // 0 is heel down, 1 toe down
  $effect(() => plate.send(value));
  const angle = $derived((plate.at - 0.5) * 2 * TILT);

  const turn = new Turn();
  let held = $state(false);

  function set(next: number) {
    if (next === value) return;
    if (next === 0 || next === 1) knock(18); // it hits its stop
    onChange(next);
  }
  function down(e: PointerEvent) {
    turn.start(e, value);
    held = true;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    const next = turn.move(e, 0, 1);
    if (next !== null) set(next);
  }
  function up(e: PointerEvent) {
    if (turn.end(e)) held = false;
  }
  function key(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const next = keyTurn(e.key, value, 1 / 20);
    if (next === null) return;
    set(next);
    e.preventDefault();
  }

  const RIDGES = Array.from({ length: 19 }, (_, i) => -99 + i * 11);
</script>

<div
  class="treadle"
  role="slider"
  tabindex="0"
  aria-label={label}
  aria-valuemin="0"
  aria-valuemax="1"
  aria-valuenow={value}
  aria-valuetext={reading}
  onpointerdown={down}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={up}
  onkeydown={key}
>
  <svg viewBox="-120 -58 240 120" aria-hidden="true">
    <defs>
      <linearGradient id="treadle-steel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" /><stop offset=".3" stop-color="#c5c8d1" /><stop offset=".62" stop-color="#8b8fa1" /><stop offset="1" stop-color="#666a7e" />
      </linearGradient>
      <linearGradient id="treadle-base" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#9a9dab" /><stop offset=".5" stop-color="#6a6e80" /><stop offset="1" stop-color="#4b4e60" />
      </linearGradient>
      <radialGradient id="treadle-bolt" cx=".35" cy=".3" r=".8">
        <stop offset="0" stop-color="#fff3c4" /><stop offset=".45" stop-color="#d9a94f" /><stop offset="1" stop-color="#84591f" />
      </radialGradient>
    </defs>

    <!-- the shadow it throws on the paint -->
    <path d="M-78 56 L-70 30 L70 30 L78 56Z" class="shade" transform="translate(12 10)" />
    <g transform="translate(13 17) rotate({angle})"><rect x="-110" y="-30" width="220" height="30" rx="9" class="shade" /></g>

    <!-- the two springs the plate rides on, squeezed as it rocks -->
    {#each [-1, 1] as side}
      {@const top = 4 + side * 56 * Math.sin((angle * Math.PI) / 180)}
      <path d={Array.from({ length: 7 }, (_, i) => `${i ? 'L' : 'M'}${side * 56 + (i % 2 ? 7 : -7)} ${(top + ((40 - top) * i) / 6).toFixed(1)}`).join('')} class="spring-ink" />
      <path d={Array.from({ length: 7 }, (_, i) => `${i ? 'L' : 'M'}${side * 56 + (i % 2 ? 7 : -7)} ${(top + ((40 - top) * i) / 6).toFixed(1)}`).join('')} class="spring" />
    {/each}
    <path d="M-19 40 L-9 -2 L9 -2 L19 40Z" fill="url(#treadle-base)" class="ink" />
    <path d="M-82 58 L-75 38 L75 38 L82 58Z" fill="url(#treadle-base)" class="ink" />

    <g transform="rotate({angle})" class="plate">
      <!-- ribbed rubber on a steel plate -->
      {#each RIDGES as x}<rect x={x - 4} y="-32" width="8" height="12" rx="3" class="rubber" />{/each}
      <rect x="-108" y="-25" width="216" height="11" rx="4" class="rubber" />
      <rect x="-111" y="-15" width="222" height="17" rx="5" fill="url(#treadle-steel)" class="ink" />
      <path d="M-104 -11.5H104" class="gleam" />
      {#each [-92, 92] as x}<circle cx={x} cy="-6.5" r="2.6" fill="#4b4e60" />{/each}
    </g>
    <circle cy="-4" r="8.5" fill="url(#treadle-bolt)" class="ink" />
    <path d="M-5 -6 L5 -2" class="ink" />
    <text x="-118" y="56">Heel</text>
    <text x="118" y="56" class="end">Toe</text>
  </svg>
  <span class="tag" class:held>{reading}</span>
</div>

<style>
  .treadle { position: relative; cursor: grab; touch-action: none; outline: none; }
  .treadle:active { cursor: grabbing; }
  svg { display: block; width: 100%; overflow: visible; }
  .ink { stroke: #17142b; stroke-width: 2; stroke-linejoin: round; }
  .shade { fill: rgb(18 14 52 / 0.42); }
  .rubber { fill: #2b2836; stroke: #17142b; stroke-width: 1.6; }
  .gleam { stroke: #fff; stroke-width: 1.6; stroke-linecap: round; opacity: 0.85; }
  .spring-ink { fill: none; stroke: #17142b; stroke-width: 6.5; stroke-linejoin: round; stroke-linecap: round; }
  .spring { fill: none; stroke: #c9ccd5; stroke-width: 3; stroke-linejoin: round; stroke-linecap: round; }
  .treadle:focus-visible .plate .ink { stroke: var(--accent, #ffae2e); }
  text { fill: var(--print); font-size: 11px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; }
  .end { text-anchor: end; }
  .tag {
    position: absolute; z-index: 3; left: 50%; bottom: 100%; padding: 2px 9px; border-radius: 5px; border: 2px solid #17142b;
    background: #fff4d6; color: #17142b; font-size: 15px; font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums;
    pointer-events: none; visibility: hidden; transform-origin: 50% 100%; transform: translateX(-50%) scale(max(1, calc(1 / var(--rack-zoom, 1))));
  }
  .tag.held, .treadle:focus-visible .tag { visibility: visible; }
</style>

<script lang="ts">
  import { FEEL } from '$lib/rack/motion.js';
  import Lamp from './Lamp.svelte';
  import { Thrown } from './throwing.svelte.js';

  // The heaviest thing on a machine: a steel paddle on a cast plate that puts it in
  // and out of circuit, under a lamp that says which.
  type Props = {
    on: boolean;
    /** What it puts in circuit. */
    label: string;
    powered: boolean;
    onChange: (on: boolean) => void;
  };
  let { on, label, powered, onChange }: Props = $props();

  // svelte-ignore state_referenced_locally
  const arm = new Thrown(() => on, FEEL.paddle, 46, 26, (v) => onChange(v));

  // Seen from the front, a paddle is longest lying up or down and widest as it points at you
  const end = $derived(-50 * arm.at);
  const wide = $derived(19 + 5 * (1 - Math.abs(arm.at)));
  const deep = $derived(9 + 11 * (1 - Math.abs(arm.at))); // how much of its rounded tip shows
  const paddle = $derived(`M-8 0 L${-wide} ${end} A${wide} ${deep} 0 0 ${end < 0 ? 1 : 0} ${wide} ${end} L8 0Z`);
</script>

<div class="main">
  <Lamp lit={powered && on} {label} size={34} />
  <div class="switch" role="switch" tabindex="0" aria-checked={on} aria-label="{label} in circuit" {...arm.handlers}>
    <svg viewBox="-48 -82 96 164" aria-hidden="true">
      <defs>
        <linearGradient id="main-plate" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#f4f4f1" /><stop offset=".45" stop-color="#c3c6cf" /><stop offset="1" stop-color="#9699a8" />
        </linearGradient>
        <linearGradient id="main-nut" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff" /><stop offset=".5" stop-color="#a9acb9" /><stop offset="1" stop-color="#5d6173" />
        </linearGradient>
        <linearGradient id="main-steel" gradientUnits="userSpaceOnUse" x1="-24" x2="24">
          <stop offset="0" stop-color="#8d91a1" /><stop offset=".14" stop-color="#f6f6f3" /><stop offset=".4" stop-color="#fff" />
          <stop offset=".56" stop-color="#b6b9c5" /><stop offset=".84" stop-color="#777b8d" /><stop offset="1" stop-color="#a5a8b5" />
        </linearGradient>
      </defs>
      <rect x="-36" y="-68" width="84" height="152" rx="10" class="shade" />
      <rect x="-44" y="-80" width="88" height="160" rx="10" fill="url(#main-plate)" class="ink" />
      <rect x="-40" y="-76" width="80" height="152" rx="7" class="edge" />
      <text y="-63">In</text>
      <text y="73">Out</text>
      <!-- the slot it travels in, and the collar it turns on -->
      <rect x="-15" y="-48" width="30" height="96" rx="15" fill="#17142b" />
      <path d="M-11 -34 V34" class="lip" />
      <circle r="27" fill="url(#main-nut)" class="ink" />
      <circle r="19" fill="#6e7284" class="ink" />
      <path d={paddle} class="shade" transform="translate({9 + 4 * (1 - Math.abs(arm.at))} {13 + 5 * (1 - Math.abs(arm.at))})" />
      <path d={paddle} fill="url(#main-steel)" class="ink" />
      <ellipse cx="0" cy={end} rx={wide - 4} ry={Math.max(1, deep - 6)} class="gleam" style:opacity={0.9 - 0.5 * Math.abs(arm.at)} />
    </svg>
  </div>
</div>

<style>
  .main { display: grid; justify-items: center; gap: 10px; }
  .switch { width: var(--main, 96px); cursor: pointer; touch-action: none; outline: none; }
  svg { display: block; width: 100%; overflow: visible; }
  .ink { stroke: #17142b; stroke-width: 2.4; stroke-linejoin: round; }
  .edge { fill: none; stroke: rgb(255 255 255 / 0.75); stroke-width: 1.6; }
  .lip { fill: none; stroke: rgb(255 255 255 / 0.2); stroke-width: 2; stroke-linecap: round; }
  .shade { fill: rgb(18 14 52 / 0.42); }
  .gleam { fill: #fff; }
  text { fill: #17142b; font-size: 14px; font-weight: 700; letter-spacing: 0.14em; text-anchor: middle; text-transform: uppercase; }
  .switch:focus-visible rect.ink { stroke: var(--accent, #ffae2e); stroke-width: 4; }
</style>

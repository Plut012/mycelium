<script lang="ts">
  import { FEEL } from '$lib/rack/motion.js';
  import { Thrown } from './throwing.svelte.js';

  // (proposed) Two copper blades on a slab of slate. Up is in its jaws and in circuit.
  // It takes what every switch takes, so a BatSwitch can go in its place.
  type Props = { on: boolean; label: string; onChange: (on: boolean) => void };
  let { on, label, onChange }: Props = $props();

  // svelte-ignore state_referenced_locally
  const arm = new Thrown(() => on, FEEL.knife, 84, 30, (v) => onChange(v));

  // The blades turn on their hinge, out towards you and then down. Nearer is bigger.
  const HINGE = 22;
  const swing = $derived(((1 - arm.at) / 2) * 118 * (Math.PI / 180));
  const along = (length: number) => HINGE - length * Math.cos(swing);
  const near = $derived(1 + 0.24 * Math.sin(swing));
  const bar = $derived(along(104));
  const tip = $derived(along(150));
  const grip = $derived(14 * near);
  const blade = (side: number) => {
    const [x, top] = [side * 30, side * 30 * near];
    return `M${x - 5} ${HINGE} L${top - 5.5 * near} ${bar} L${top + 5.5 * near} ${bar} L${x + 5} ${HINGE}Z`;
  };
</script>

<div class="knife" role="switch" tabindex="0" aria-checked={on} aria-label={label} {...arm.handlers}>
  <svg viewBox="-62 -140 124 250" aria-hidden="true">
    <defs>
      <linearGradient id="knife-brass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff3c4" /><stop offset=".4" stop-color="#d9a94f" /><stop offset="1" stop-color="#84591f" />
      </linearGradient>
      <linearGradient id="knife-copper" x1="0" x2="1">
        <stop offset="0" stop-color="#ffd2ae" /><stop offset=".4" stop-color="#e08b57" /><stop offset="1" stop-color="#8d4523" />
      </linearGradient>
      <linearGradient id="knife-grip" x1="0" x2="1">
        <stop offset="0" stop-color="#4a4658" /><stop offset=".3" stop-color="#8b87a0" /><stop offset=".5" stop-color="#35323f" /><stop offset="1" stop-color="#15131f" />
      </linearGradient>
    </defs>
    <rect x="-48" y="-92" width="112" height="206" rx="7" class="shade" />
    <rect x="-58" y="-104" width="116" height="206" rx="7" fill="#48505c" class="ink" />
    <path d="M-56 -60 L10 -102 H50 L-56 -18Z M-56 60 L56 -24 V-2 L-56 84Z" fill="#535c69" />
    <rect x="-54.5" y="-100.500" width="109" height="199" rx="4" class="edge" />
    {#each [[-48, -94], [48, -94], [-48, 92], [48, 92]] as [x, y]}<circle cx={x} cy={y} r="4" fill="url(#knife-brass)" class="ink thin" />{/each}
    <text y="-88">In</text>
    <text y="95">Out</text>

    {#each [-30, 30] as x}
      <!-- jaws at the top, and a hinge below -->
      <rect x={x - 12} y="-66" width="24" height="30" rx="3" fill="url(#knife-brass)" class="ink" />
      <rect x={x - 6.5} y="-69" width="13" height="36" fill="#17142b" />
      <rect x={x - 13} y={HINGE - 12} width="26" height="28" rx="3" fill="url(#knife-brass)" class="ink" />
    {/each}

    <g transform="translate({8 + 12 * Math.sin(swing)} {11 + 16 * Math.sin(swing)})" class="shade">
      <path d={blade(-1)} /><path d={blade(1)} />
      <rect x={-41 * near} y={bar - 8 * near} width={82 * near} height={16 * near} rx="4" />
      <rect x={-grip} y={Math.min(bar, tip) - grip * 0.6} width={2 * grip} height={Math.abs(tip - bar) + grip * 1.2} rx={grip} />
    </g>
    {#each [-1, 1] as side}<path d={blade(side)} fill="url(#knife-copper)" class="ink" />{/each}
    {#each [-30, 30] as x}<circle cx={x} cy={HINGE} r="5.5" fill="url(#knife-brass)" class="ink" />{/each}
    {#if swing > Math.PI / 2}{@render handle()}{/if}
    <rect x={-41 * near} y={bar - 8 * near} width={82 * near} height={16 * near} rx="4" fill="#2b2836" class="ink" />
    <path d="M{-36 * near} {bar - 4 * near}H{36 * near}" class="sheen" />
    {#if swing <= Math.PI / 2}{@render handle()}{/if}
  </svg>
</div>

{#snippet handle()}
  <rect x={-grip} y={Math.min(bar, tip) - grip * 0.6} width={2 * grip} height={Math.abs(tip - bar) + grip * 1.2} rx={grip} fill="url(#knife-grip)" class="ink" />
  <ellipse cx="0" cy={tip} rx={grip * 0.66} ry={grip * 0.66 * Math.max(0.24, Math.sin(swing))} class="tip" />
{/snippet}

<style>
  .knife { width: var(--knife, 124px); cursor: grab; touch-action: none; outline: none; }
  .knife:active { cursor: grabbing; }
  svg { display: block; width: 100%; overflow: visible; }
  .ink { stroke: #17142b; stroke-width: 2.4; stroke-linejoin: round; }
  .thin { stroke-width: 1.5; }
  .edge { fill: none; stroke: rgb(255 255 255 / 0.2); stroke-width: 1.5; }
  .shade { fill: rgb(12 10 34 / 0.46); }
  .sheen { stroke: #77738a; stroke-width: 2; stroke-linecap: round; }
  .tip { fill: #6a667e; }
  text { fill: #f6e9cb; font-size: 12.5px; font-weight: 600; letter-spacing: 0.14em; text-anchor: middle; text-transform: uppercase; }
  .knife:focus-visible rect.ink:first-of-type { stroke: var(--accent, #ffae2e); }
</style>

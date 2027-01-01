<script lang="ts">
  import { FEEL } from '$lib/rack/motion.js';
  import BatSwitch from './BatSwitch.svelte';
  import { knock, Moving } from './moving.svelte.js';

  // (proposed) A switch under a red cover. Lift the cover, then throw the switch.
  // Shutting the cover knocks the switch off again, as on an aircraft's panel.
  // It takes what every switch takes, so a BatSwitch can go in its place.
  type Props = { on: boolean; label: string; onChange: (on: boolean) => void };
  let { on, label, onChange }: Props = $props();

  // svelte-ignore state_referenced_locally
  let open = $state(on);
  const cover = new Moving(() => (open ? 1 : 0), FEEL.guard);
  $effect(() => cover.send(open ? 1 : 0));

  function lift() {
    knock(open ? 24 : 12);
    open = !open;
    if (!open && on) onChange(false);
  }

  // It turns on its hinge, out towards you and then up. Nearer is wider.
  const HINGE = -38;
  const swing = $derived(cover.at * 112 * (Math.PI / 180));
  const edge = $derived(HINGE + 84 * Math.cos(swing));
  const near = $derived(28 + 6 * Math.sin(swing));
  const inside = $derived(swing > Math.PI / 2);
  const sheet = $derived(`M-28 ${HINGE} L${-near} ${edge} H${near} L28 ${HINGE}Z`);
  const ridge = $derived(HINGE + 62 * Math.cos(swing));
</script>

<div class="guarded">
  <svg viewBox="-42 -54 84 116" aria-hidden="true">
    <defs>
      <linearGradient id="guard-plate" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f4f4f1" /><stop offset=".5" stop-color="#b9bcc7" /><stop offset="1" stop-color="#8a8ea0" />
      </linearGradient>
    </defs>
    <rect x="-28" y="-40" width="66" height="100" rx="8" class="shade" />
    <rect x="-35" y="-50" width="70" height="102" rx="8" fill="url(#guard-plate)" class="ink" />
  </svg>
  <div class="under" inert={!open}><BatSwitch {on} {label} {onChange} /></div>
  <svg class="over" viewBox="-42 -54 84 116" aria-hidden="true">
    <path d={sheet} class="shade" transform="translate({5 + 9 * Math.sin(swing)} {6 + 12 * Math.sin(swing)})" />
    <path d={sheet} fill={inside ? '#8f1a22' : '#dc2f26'} class="ink" />
    {#if inside}
      <path d="M-20 {HINGE - 4} L{-near + 7} {edge + 6} H{near - 7} L20 {HINGE - 4}Z" fill="#741119" />
    {:else}
      <path d="M-22 {HINGE + 3} L{-near + 6} {ridge} H{-near * 0.2} L-9 {HINGE + 3}Z" fill="#f4705a" />
      <path d="M{-near + 1} {ridge} H{near - 1}" class="fold" />
      <path d="M{-near + 5} {(ridge + edge) / 2} H{near - 5}" class="lip" />
    {/if}
    <rect x="-33" y={HINGE - 7} width="66" height="11" rx="5.500" fill="url(#guard-plate)" class="ink" />
    <path d="M-14 {HINGE - 6} V{HINGE + 3} M14 {HINGE - 6} V{HINGE + 3}" class="knuckle" />
  </svg>
  <button class="cover" class:open aria-expanded={open} aria-label="{label} cover" onclick={lift}></button>
</div>

<style>
  .guarded { position: relative; width: var(--guard, 84px); }
  svg { display: block; width: 100%; overflow: visible; pointer-events: none; }
  .over { position: absolute; inset: 0; }
  .under { position: absolute; left: 50%; top: 54.3%; transform: translate(-50%, -50%); }
  .ink { stroke: #17142b; stroke-width: 2.4; stroke-linejoin: round; }
  .shade { fill: rgb(18 14 52 / 0.4); }
  .fold { stroke: #8f1a22; stroke-width: 2.4; }
  .lip { stroke: #f9a08e; stroke-width: 3; stroke-linecap: round; }
  .knuckle { stroke: #17142b; stroke-width: 1.6; }
  /* Over the switch when it's shut, and up out of the way when it isn't */
  .cover { position: absolute; left: 6%; right: 6%; top: 2%; bottom: 4%; padding: 0; border: 0; border-radius: 8px; background: none; cursor: pointer; touch-action: manipulation; outline: none; }
  .cover.open { top: -24%; bottom: 80%; }
  .cover:focus-visible { outline: 3px solid var(--accent, #ffae2e); }
</style>

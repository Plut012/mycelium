<script lang="ts">
  import { FEEL } from '$lib/rack/motion.js';
  import { knock, Moving } from './moving.svelte.js';

  type Props = { on: boolean; label: string; onChange: (on: boolean) => void };
  let { on, label, onChange }: Props = $props();

  const bat = new Moving(() => (on ? 1 : -1), FEEL.bat); // 1 is up
  $effect(() => bat.send(on ? 1 : -1));
  const tip = $derived({ y: -27 * bat.at, r: 7 + 2.5 * (1 - Math.abs(bat.at)) });
  const shape = $derived(`M-3.6 0 L${-tip.r + 1} ${tip.y} A${tip.r} ${tip.r} 0 1 ${bat.at > 0 ? 1 : 0} ${tip.r - 1} ${tip.y} L3.6 0Z`);

  function flip() {
    knock(12);
    onChange(!on);
  }
</script>

<button class="switch" role="switch" aria-checked={on} aria-label={label} onclick={flip}>
  <svg viewBox="-32 -42 64 84" aria-hidden="true">
    <defs>
      <linearGradient id="bat-steel" gradientUnits="userSpaceOnUse" x1="-9" x2="9">
        <stop offset="0" stop-color="#7d8192" /><stop offset=".3" stop-color="#fff" />
        <stop offset=".5" stop-color="#c9ccd5" /><stop offset=".8" stop-color="#6a6e80" /><stop offset="1" stop-color="#a5a8b5" />
      </linearGradient>
      <linearGradient id="bat-nut" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff" /><stop offset=".5" stop-color="#b3b6c1" /><stop offset="1" stop-color="#6a6e80" />
      </linearGradient>
    </defs>
    <circle cx="5" cy="6" r="21" class="shade" />
    <polygon points="-19,-11 0,-22 19,-11 19,11 0,22 -19,11" fill="url(#bat-nut)" class="ink" />
    <circle r="13.5" fill="#8d91a1" class="ink" />
    <circle r="7.5" fill="#17142b" />
    <path d={shape} class="shade" transform="translate(9 11)" />
    <path d={shape} fill="url(#bat-steel)" class="ink" />
  </svg>
</button>

<style>
  .switch { width: 64px; padding: 0; border: 0; background: none; cursor: pointer; touch-action: manipulation; outline: none; }
  svg { display: block; width: 100%; overflow: visible; }
  .ink { stroke: #17142b; stroke-width: 2; stroke-linejoin: round; }
  .shade { fill: rgb(18 14 52 / 0.42); }
  .switch:focus-visible polygon { stroke: var(--accent, #ffae2e); }
</style>

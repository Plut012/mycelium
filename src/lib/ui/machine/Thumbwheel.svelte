<script lang="ts">
  import { FEEL } from '$lib/rack/motion.js';
  import { scrolls } from './scrolling.js';
  import { Settling } from './settling.svelte.js';

  // (proposed) The edge of a ribbed wheel, standing out of the panel beside a window
  // with its number in. It takes what a Selector takes, so one can go in its place.
  type Props = {
    options: readonly { id: number; name: string }[];
    value: number;
    label: string;
    onChange: (id: number) => void;
  };
  let { options, value, label, onChange }: Props = $props();

  const last = $derived(options.length - 1);
  const now = $derived(Math.max(0, options.findIndex((o) => o.id === value)));
  const wheel = new Settling({
    count: () => options.length,
    now: () => now,
    feel: FEEL.wheel,
    heft: 8,
    sweep: () => last * 15, // pixels from one number to the next
    /** A push on its upper half rolls it up by one, and on its lower half down. */
    pressed: (e) => {
      const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
      return now + (e.clientY < box.top + box.height / 2 ? 1 : -1);
    },
    onChange: (i) => onChange(options[i].id),
  });

  const LINE = 34; // between numbers on the drum
  const shown = $derived([-1, 0, 1].map((d) => Math.round(wheel.at) + d).filter((i) => i >= 0 && i <= last));
  // Ribs round the edge of a wheel: close together where it curves away
  const ribs = $derived(Array.from({ length: 11 }, (_, i) => {
    const turn = ((i - 5 + ((wheel.at * 1.6) % 1)) / 11) * Math.PI;
    return { y: -41 * Math.sin(turn), light: Math.cos(turn) };
  }));
</script>

<div class="thumbwheel">
  <div
    class="body"
    role="slider"
    tabindex="0"
    aria-label={label}
    aria-valuemin={options[0].id}
    aria-valuemax={options[last].id}
    aria-valuenow={value}
    use:scrolls={wheel.by}
    {...wheel.handlers}
  >
    <svg viewBox="-54 -46 108 92" aria-hidden="true">
      <defs>
        <linearGradient id="wheel-steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff" /><stop offset=".45" stop-color="#b9bcc7" /><stop offset="1" stop-color="#7d8192" />
        </linearGradient>
        <linearGradient id="wheel-drum" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000" stop-opacity=".6" /><stop offset=".34" stop-color="#000" stop-opacity="0" />
          <stop offset=".66" stop-color="#000" stop-opacity="0" /><stop offset="1" stop-color="#000" stop-opacity=".6" />
        </linearGradient>
        <linearGradient id="wheel-rubber" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#17142b" /><stop offset=".3" stop-color="#5a5570" /><stop offset=".5" stop-color="#37334a" /><stop offset="1" stop-color="#0e0c18" />
        </linearGradient>
        <clipPath id="wheel-window"><rect x="-43" y="-25" width="50" height="50" rx="4" /></clipPath>
      </defs>
      <rect x="-42" y="-27" width="102" height="72" rx="8" class="shade" />
      <rect x="-51" y="-36" width="102" height="72" rx="8" fill="url(#wheel-steel)" class="ink" />
      <rect x="-43" y="-25" width="50" height="50" rx="4" fill="#fff4d6" class="ink" />
      <g clip-path="url(#wheel-window)">
        {#each shown as i (i)}<text x="-18" y={(wheel.at - i) * LINE + 11}>{options[i].name}</text>{/each}
        <rect x="-43" y="-25" width="50" height="50" fill="url(#wheel-drum)" />
      </g>
      <rect x="-43" y="-25" width="50" height="50" rx="4" fill="none" class="ink" />
      <!-- the wheel stands out of its slot, above and below -->
      <rect x="21" y="-38" width="30" height="88" rx="6" class="shade" />
      <rect x="14" y="-43" width="30" height="86" rx="6" fill="url(#wheel-rubber)" class="ink" />
      {#each ribs as { y, light }}<path d="M17 {y}H41" stroke-width={1 + 3.4 * light} style:stroke="rgb(205 200 225 / {0.14 + 0.42 * light})" />{/each}
    </svg>
  </div>
  <span class="label">{label}</span>
</div>

<style>
  .thumbwheel { display: grid; justify-items: center; }
  .body { width: var(--wheel, 104px); cursor: ns-resize; touch-action: none; outline: none; }
  svg { display: block; width: 100%; overflow: visible; }
  .ink { stroke: #17142b; stroke-width: 2.2; }
  .shade { fill: rgb(18 14 52 / 0.4); }
  text { fill: #17142b; font-size: 31px; font-weight: 600; text-anchor: middle; font-variant-numeric: tabular-nums; }
  .body:focus-visible rect.ink { stroke: var(--accent, #ffae2e); }
  .label { margin-top: 7px; font-size: 13px; font-weight: 600; line-height: 18px; letter-spacing: 0.12em; text-transform: uppercase; }
</style>

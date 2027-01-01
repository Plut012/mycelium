<script lang="ts" module>
  /** Settings that are whole numbers, for a selector or a wheel. */
  export const whole = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => ({ id: from + i, name: String(from + i) }));
</script>

<script lang="ts" generics="T extends string | number">
  import { angleOfSetting, settingTowards, sweepOf } from '$lib/rack/selecting.js';
  import { FEEL } from '$lib/rack/motion.js';
  import { scrolls } from './scrolling.js';
  import { Settling } from './settling.svelte.js';
  import Tag from './Tag.svelte';

  // A pointer knob on a rotary switch. It clunks from one printed setting to the next
  // and rests only on them. Drag it, scroll it, or press a setting to go straight there.
  type Props = {
    options: readonly { id: T; name: string; /** In full, where what is printed is short. */ says?: string }[];
    value: T;
    label: string;
    size?: number;
    onChange: (id: T) => void;
  };
  let { options, value, label, size = 62, onChange }: Props = $props();

  const now = $derived(Math.max(0, options.findIndex((o) => o.id === value)));
  const reading = $derived(options[now].says ?? options[now].name);

  const knob = new Settling({
    count: () => options.length,
    now: () => now,
    feel: FEEL.selector,
    heft: 14,
    sweep: () => sweepOf(options.length),
    /** The printing goes straight to what it says. */
    pressed: (e) => {
      const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const scale = box.width / (half * 2);
      const x = (e.clientX - box.left) / scale - half;
      const y = (e.clientY - box.top) / scale - top;
      return Math.hypot(x, y) > size * 0.45 ? settingTowards(x, y, options.length) : null;
    },
    onChange: (i) => onChange(options[i].id),
  });
  const angle = $derived(angleOfSetting(knob.at, options.length));

  // ── What is printed around it ──
  const marks = $derived(options.map(({ name }, i) => {
    const turn = angleOfSetting(i, options.length);
    const a = (turn * Math.PI) / 180;
    const at = (r: number) => ({ x: r * Math.sin(a), y: -r * Math.cos(a) });
    const side = Math.abs(at(1).x) < 0.2 ? 0 : Math.sign(a);
    const wide = [...name].reduce((w, c) => w + (/[1/.ilfrtI ]/.test(c) ? 4.9 : 7.6), 2); // near enough to leave room for it
    const text = at(size / 2 + (name.length < 3 ? 17 : side ? 14 : 15));
    const centred = name.length < 3 || !side;
    return { name, from: at(size / 2 + 2), to: at(size / 2 + 8), text, anchor: centred ? 'middle' : side > 0 ? 'start' : 'end', reach: Math.abs(text.x) + (centred ? wide / 2 : wide) };
  }));
  const half = $derived(Math.ceil(Math.max(size * 0.62, ...marks.map((m) => m.reach))));
  const top = $derived(Math.ceil(size / 2 + 24));
  const foot = $derived(Math.ceil(Math.max(size * 0.56, ...marks.map((m) => m.text.y + 7))));
  const edge = $derived.by(() => {
    const r = size / 2 + 5;
    const [a, b] = [0, options.length - 1].map((i) => (angleOfSetting(i, options.length) * Math.PI) / 180);
    return `M${r * Math.sin(a)} ${-r * Math.cos(a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${r * Math.sin(b)} ${-r * Math.cos(b)}`;
  });

  /** The sun stays where it is while the knob turns under it, so its two faces change. */
  const face = (side: 1 | -1) => {
    const normal = ((angle + side * 90 + 45) * Math.PI) / 180; // from the sun, upper left
    const light = 50 + 50 * Math.cos(normal);
    return `color-mix(in srgb, #fffaf0 ${light.toFixed(0)}%, #bfa673)`;
  };
</script>

<div class="selector">
  <div
    class="body"
    role="slider"
    tabindex="0"
    aria-label={label}
    aria-valuemin="0"
    aria-valuemax={options.length - 1}
    aria-valuenow={now}
    aria-valuetext={reading}
    style:width="{half * 2}px"
    style:height="{top + foot}px"
    use:scrolls={knob.by}
    {...knob.handlers}
  >
    <svg viewBox="{-half} {-top} {half * 2} {top + foot}" aria-hidden="true">
      <path d={edge} class="edge" />
      {#each marks as { name, from, to, text, anchor }}
        <path d="M{from.x} {from.y}L{to.x} {to.y}" class="mark" />
        <text x={text.x} y={text.y + 4.5} text-anchor={anchor}>{name}</text>
      {/each}
      <g transform="scale({size / 100})">
        <circle cx="7" cy="9" r="36" class="shade" />
        <g transform="translate(13 17) rotate({angle})"><path d="M0 -50 L19 -6 L17 32 Q0 46 -17 32 L-19 -6Z" class="shade" /></g>
        <circle r="36" class="skirt" />
        <g transform="rotate({angle})">
          <path d="M0 -50 L0 40 Q-11 39 -17 32 L-19 -6Z" style:fill={face(-1)} />
          <path d="M0 -50 L0 40 Q11 39 17 32 L19 -6Z" style:fill={face(1)} />
          <path d="M0 -50 L19 -6 L17 32 Q0 46 -17 32 L-19 -6Z" class="ink" />
          <path d="M0 -45 L0 -10" class="line" />
        </g>
      </g>
    </svg>
    <Tag held={knob.held}>{reading}</Tag>
  </div>
  <span class="label">{label}</span>
</div>

<style>
  .selector { display: grid; justify-items: center; }
  .body { position: relative; cursor: grab; touch-action: none; outline: none; }
  .body:active { cursor: grabbing; }
  svg { display: block; overflow: visible; }
  .edge { fill: none; stroke: var(--print); stroke-width: 1.6; }
  .mark { stroke: var(--print); stroke-width: 2.6; stroke-linecap: round; }
  text { fill: var(--print); font-size: 12.5px; font-weight: 600; }
  .shade { fill: rgb(18 14 52 / 0.36); }
  .skirt { fill: #e3d0a2; stroke: #17142b; stroke-width: 3; }
  .ink { fill: none; stroke: #17142b; stroke-width: 3; stroke-linejoin: round; }
  .line { stroke: #17142b; stroke-width: 4.5; stroke-linecap: round; }
  .body:focus-visible .skirt { stroke: var(--accent, #ffae2e); stroke-width: 6; }
  .label { position: relative; margin-top: 2px; font-size: 13px; font-weight: 600; line-height: 18px; letter-spacing: 0.12em; text-transform: uppercase; }
</style>

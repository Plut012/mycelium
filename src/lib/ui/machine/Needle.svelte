<script lang="ts">
  import { onMount } from 'svelte';
  import { FEEL, Spring } from '$lib/rack/motion.js';
  import { mean, needleFor, rms, vuMark } from '$lib/rack/level.js';
  import { followInView } from './clock.js';
  import type { Gauge } from './types.js';

  type Props = {
    label: string;
    powered: boolean;
    analyser?: AnalyserNode | null;
    /** How loud a sound is, or where a control signal stands between -1 and 1. */
    shows?: 'level' | 'swing';
    /** Anything else it can point at, instead of an analyser. */
    gauge?: Gauge;
  };
  let { label, powered, analyser = null, shows = 'level', gauge }: Props = $props();

  const SWING = 47;
  const angle = (at: number) => -SWING + at * 2 * SWING;
  const around = (at: number, r: number) => {
    const a = ((angle(at) - 90) * Math.PI) / 180;
    return { x: +(100 + r * Math.cos(a)).toFixed(2), y: +(122 + r * Math.sin(a)).toFixed(2) };
  };
  const arc = (from: number, to: number) => {
    const a = around(from, 78);
    const b = around(to, 78);
    return `M${a.x} ${a.y} A78 78 0 0 1 ${b.x} ${b.y}`;
  };

  type Tick = Gauge['ticks'][number];
  const named = new Set([-20, -10, -5, -3, 0, 3]);
  const LEVEL: Tick[] = [-20, -10, -7, -5, -3, -2, -1, 0, 1, 2, 3].map((vu) => ({
    at: vuMark(vu), text: named.has(vu) ? String(Math.abs(vu)) : undefined, hot: vu >= 0,
  }));
  const swingText: Record<number, string> = { 0: '−', 5: '0', 10: '+' };
  const DRIFT: Tick[] = Array.from({ length: 11 }, (_, i) => ({ at: i / 10, text: swingText[i] }));
  const ticks = $derived(gauge?.ticks ?? (shows === 'level' ? LEVEL : DRIFT));
  const hot = $derived(!gauge && shows === 'level' ? vuMark(0) : 1); // where the red begins

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const feel = calm ? { ...FEEL.needle, damping: 2 * Math.sqrt(FEEL.needle.stiffness) } : FEEL.needle;
  const spring = new Spring(0, feel);

  let figure: HTMLElement;
  let needle: SVGGElement;

  const draw = () => needle.setAttribute('transform', `rotate(${angle(spring.position).toFixed(2)} 100 122)`);

  /** A control signal is read from its latest moment, so the needle can follow a quick one. */
  const LATEST = 256;

  $effect(() => {
    const reads = powered ? (gauge?.read ?? reader()) : null;
    const stop = followInView(figure, (seconds) => {
      spring.target = reads?.() ?? 0;
      if (spring.settled) {
        if (!reads) stop(); // at rest until the mains come back
        return false;
      }
      spring.step(seconds);
      draw();
      return true;
    });
    return stop;
  });

  function reader(): (() => number) | null {
    const source = analyser;
    if (!source) return null;
    const samples = new Float32Array(source.fftSize);
    return () => {
      source.getFloatTimeDomainData(samples);
      return shows === 'level' ? Math.min(1.2, needleFor(rms(samples))) : 0.5 + mean(samples.subarray(-LATEST)) / 2;
    };
  }
  onMount(draw);
</script>

<figure class:powered bind:this={figure}>
  <svg viewBox="0 0 200 112" role="img" aria-label="{label} meter">
    <defs>
      <radialGradient id="meter-light" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#fff3c9" /><stop offset="1" stop-color="#ffd98a" /></radialGradient>
      <clipPath id="meter-window"><rect x="8" y="8" width="184" height="96" rx="7" /></clipPath>
      <linearGradient id="meter-rim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff" /><stop offset=".4" stop-color="#a3a7b6" /><stop offset=".6" stop-color="#e9e9e6" /><stop offset="1" stop-color="#666a7e" />
      </linearGradient>
    </defs>
    <rect x="8" y="10" width="192" height="106" rx="12" class="shade" />
    <rect x="1.5" y="1.5" width="197" height="109" rx="12" fill="url(#meter-rim)" class="ink" />
    <g clip-path="url(#meter-window)">
      <rect width="200" height="112" fill="#a89a7c" />
      <rect class="light" width="200" height="112" fill="url(#meter-light)" />
      <path d={arc(0, hot)} class="arc" />
      {#if hot < 1}<path d={arc(hot, 1)} class="arc hot" />{/if}
      {#each ticks as { at, text, hot }}
        {@const a = around(at, 78)}
        {@const b = around(at, text ? 87 : 83)}
        {@const t = around(at, 94)}
        <path d="M{a.x} {a.y} L{b.x} {b.y}" class="tick" class:hot />
        {#if text}<text x={t.x} y={t.y + 3} class:hot>{text}</text>{/if}
      {/each}
      <text x="100" y="74" class="name">{label}</text>
      <g bind:this={needle}>
        <path d="M102.5 124 L102.5 46" class="needle-shade" />
        <path d="M98.6 122 L99.6 36 L100.4 36 L101.4 122Z" fill="#17142b" />
      </g>
      <path d="M62 112 a38 24 0 0 1 76 0Z" fill="#17142b" />
      <polygon points="20,0 74,0 18,112 -36,112" fill="#fff" opacity=".17" />
    </g>
    <rect x="8" y="8" width="184" height="96" rx="7" fill="none" class="ink" />
  </svg>
</figure>

<style>
  figure { margin: 0; }
  svg { display: block; width: 100%; overflow: visible; }
  .ink { stroke: #17142b; stroke-width: 2; }
  .shade { fill: rgb(18 14 52 / 0.4); }
  /* the lamp behind the dial warms up rather than snapping on */
  .light { opacity: 0; transition: opacity 0.5s ease-out; }
  .powered .light { opacity: 1; transition: opacity 1.1s cubic-bezier(0.5, 0, 0.3, 1) 0.1s; }
  .arc { fill: none; stroke: #17142b; stroke-width: 1.6; }
  .arc.hot { stroke: #b3202a; stroke-width: 5; }
  .tick { stroke: #17142b; stroke-width: 1.6; }
  .tick.hot { stroke: #b3202a; }
  text { fill: #17142b; font: 600 10px 'Jost Variable', sans-serif; text-anchor: middle; }
  text.hot { fill: #b3202a; }
  figure:not(.powered) text.hot { fill: #6b0f18; }
  .name { letter-spacing: 0.14em; text-transform: uppercase; }
  .needle-shade { stroke: rgb(60 30 0 / 0.25); stroke-width: 2; }
</style>

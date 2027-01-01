<script lang="ts">
  import { FEEL, Spring } from '$lib/rack/motion.js';
  import { needleFor, rms, vuMark } from '$lib/rack/level.js';

  type Props = { analyser: AnalyserNode | null; label: string; powered: boolean };
  let { analyser, label, powered }: Props = $props();

  const SWING = 47;
  const angle = (at: number) => -SWING + at * 2 * SWING;
  const around = (at: number, r: number) => {
    const a = ((angle(at) - 90) * Math.PI) / 180;
    return `${(100 + r * Math.cos(a)).toFixed(2)} ${(122 + r * Math.sin(a)).toFixed(2)}`;
  };
  const marks = [-20, -10, -7, -5, -3, -2, -1, 0, 1, 2, 3];
  const named = new Set([-20, -10, -5, -3, 0, 3]);

  let needle: SVGGElement;

  $effect(() => {
    const spring = new Spring(0, FEEL.needle);
    const samples = new Float32Array(analyser?.fftSize ?? 0);
    const source = powered ? analyser : null;
    let last = performance.now();
    let frame = requestAnimationFrame(function draw(now) {
      if (source) source.getFloatTimeDomainData(samples);
      spring.target = source ? Math.min(1.2, needleFor(rms(samples))) : 0;
      spring.step(Math.max(0, now - last) / 1000);
      last = now;
      needle.setAttribute('transform', `rotate(${angle(spring.position)} 100 122)`);
      frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  });
</script>

<figure class:powered>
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
      <path d="M{around(0, 78)} A78 78 0 0 1 {around(vuMark(0), 78)}" class="arc" />
      <path d="M{around(vuMark(0), 78)} A78 78 0 0 1 {around(1, 78)}" class="arc hot" />
      {#each marks as vu}
        <path d="M{around(vuMark(vu), 78)} L{around(vuMark(vu), named.has(vu) ? 87 : 83)}" class="tick" class:hot={vu >= 0} />
        {#if named.has(vu)}
          {@const [x, y] = around(vuMark(vu), 94).split(' ')}
          <text {x} y={+y + 3} class:hot={vu >= 0}>{Math.abs(vu)}</text>
        {/if}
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
  text { fill: #17142b; font: 600 9px 'Jost Variable', sans-serif; text-anchor: middle; }
  text.hot { fill: #b3202a; }
  .name { font-size: 9.5px; letter-spacing: 0.16em; text-transform: uppercase; }
  .needle-shade { stroke: rgb(60 30 0 / 0.25); stroke-width: 2; }
</style>

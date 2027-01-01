<script lang="ts">
  import type { Hex } from '$lib/music/hexes.js';

  // Keys you can slide between. Each one sinks while its note sounds.
  type Props = {
    hexes: Hex[];
    playing: ReadonlySet<number>;
    label: string;
    onNoteOn: (midi: number) => void;
    onNoteOff: (midi: number) => void;
  };
  let { hexes, playing, label, onNoteOn, onNoteOff }: Props = $props();

  const SIZE = 24;
  const ROOT3 = Math.sqrt(3);
  const xOf = ({ q, r }: Hex) => SIZE * ROOT3 * (q + r / 2);
  const yOf = ({ r }: Hex) => SIZE * 1.5 * r;
  const corners = (size: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 180) * (60 * i + 30);
      return `${(size * Math.cos(a)).toFixed(2)},${(size * Math.sin(a)).toFixed(2)}`;
    }).join(' ');
  const WELL = corners(SIZE);
  const CAP = corners(SIZE - 2);
  const TOP = corners(SIZE - 5.5);

  const viewBox = $derived.by(() => {
    const xs = hexes.map(xOf);
    const ys = hexes.map(yOf);
    const [left, top] = [Math.min(...xs) - SIZE, Math.min(...ys) - SIZE - 1];
    return `${left} ${top} ${Math.max(...xs) + SIZE - left} ${Math.max(...ys) + SIZE + 5 - top}`;
  });

  const fingers = new Map<number, number>();

  function under(e: PointerEvent): Hex | null {
    const svg = e.currentTarget as SVGSVGElement;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
    let best: Hex | null = null;
    let nearest = SIZE;
    for (const hex of hexes) {
      const d = Math.hypot(p.x - xOf(hex), p.y - yOf(hex));
      if (d < nearest) [nearest, best] = [d, hex];
    }
    return best;
  }
  function touch(pointerId: number, midi: number) {
    const before = fingers.get(pointerId);
    if (before === midi) return;
    if (before !== undefined) lift(pointerId);
    fingers.set(pointerId, midi);
    onNoteOn(midi);
  }
  function lift(pointerId: number) {
    const midi = fingers.get(pointerId);
    fingers.delete(pointerId);
    // Another finger may still be on the same key
    if (midi !== undefined && ![...fingers.values()].includes(midi)) onNoteOff(midi);
  }
  function down(e: PointerEvent) {
    e.preventDefault();
    (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
    const hex = under(e);
    if (hex) touch(e.pointerId, hex.midi);
  }
  function move(e: PointerEvent) {
    if (!fingers.has(e.pointerId)) return;
    const hex = under(e);
    if (hex) touch(e.pointerId, hex.midi);
  }
  const up = (e: PointerEvent) => lift(e.pointerId);

  $effect(() => () => { for (const id of [...fingers.keys()]) lift(id); });
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<svg
  class="hexes"
  {viewBox}
  role="application"
  aria-label={label}
  onpointerdown={down}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={up}
>
  {#each hexes as hex (`${hex.q},${hex.r}`)}
    <g transform="translate({xOf(hex).toFixed(2)} {yOf(hex).toFixed(2)})" class:natural={hex.natural} class:down={playing.has(hex.midi)} data-note={hex.midi}>
      <polygon points={WELL} class="well" />
      <polygon points={CAP} class="side" transform="translate(0 2.5)" />
      <g class="cap">
        <polygon points={CAP} class="edge" />
        <polygon points={TOP} class="top" />
        {#if hex.key}
          <text y="0" class="big">{hex.key}</text>
          <text y="11.5" class="small">{hex.note}{hex.octave}</text>
        {:else}
          <text y="2" class="big">{hex.note}</text>
          <text y="12" class="small">{hex.octave}</text>
        {/if}
      </g>
    </g>
  {/each}
</svg>

<style>
  .hexes { display: block; width: 100%; height: 100%; cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; }
  .well { fill: #17142b; }
  .side { fill: #0c0a17; }
  .edge { fill: #5b566c; }
  .top { fill: #322e42; }
  text { fill: #f7ecd2; }
  .natural .side { fill: #a08c5f; }
  .natural .edge { fill: #fffaf0; }
  .natural .top { fill: #f3e6c8; }
  .natural text { fill: #17142b; }
  .cap { transition: transform 0.05s; }
  .down .cap { transform: translateY(2.5px); }
  .down .edge { fill: #ffd98a; }
  .down .top { fill: #c2512a; }
  .down.natural .edge { fill: #fff3c9; }
  .down.natural .top { fill: #ffb83d; }
  text { text-anchor: middle; font-family: 'Jost Variable', sans-serif; pointer-events: none; }
  .big { font-size: 12.5px; font-weight: 600; }
  .small { font-size: 8.5px; font-weight: 500; }
  @media (prefers-reduced-motion: reduce) { .cap { transition: none; } }
</style>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { ModuleManifest } from '$lib/engine/Module.js';
  import type { PortDefinition } from '$lib/engine/Port.js';
  import Jack from './Jack.svelte';
  import type { Mount } from './types.js';

  // The body of a machine. It fills its footprint, and puts a jack on the bottom
  // edge for every port: in on the left, out on the right, the rest between.
  type Props = Mount & {
    manifest: ModuleManifest;
    maker?: string;
    /** Enamel colour, and the shapes painted over it in a 100 × 100 space. */
    paint: string;
    shapes?: { points: string; fill: string }[];
    /** Colour of the printing. It must be readable on every shape. */
    print?: string;
    /** Goes between the jacks. */
    foot?: Snippet;
    /** Jacks with their names above, for one too narrow to have them beside. */
    stacked?: boolean;
    children: Snippet;
  };
  let {
    manifest, maker, paint, shapes = [], print = '#f6e9cb', foot, stacked = false, children,
    moduleId, plugs, answer,
  }: Props = $props();

  const split = (ports: PortDefinition[]) => ({
    audio: ports.filter((p) => p.type === 'audio'),
    other: ports.filter((p) => p.type !== 'audio'),
  });
  const inputs = $derived.by(() => { const { audio, other } = split(manifest.inputs); return [...audio, ...other]; });
  const outputs = $derived.by(() => { const { audio, other } = split(manifest.outputs); return [...other, ...audio]; });
</script>

{#snippet jacks(ports: PortDefinition[])}
  <div class="jacks">
    {#each ports as port (port.id)}
      <Jack {port} {moduleId} {stacked} cable={plugs.get(port.id)} answer={answer?.(port.id)} />
    {/each}
  </div>
{/snippet}

<section class="plate" class:stacked style:--paint={paint} style:--print={print} aria-label={manifest.name} data-drag-handle>
  <svg class="enamel" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    {#each shapes as shape}<polygon points={shape.points} fill={shape.fill} />{/each}
  </svg>
  {#each [18, 74, -35, 52] as turn, i}<i class="screw s{i}" style:--turn="{turn}deg"></i>{/each}
  <header>
    <h2>{manifest.name}</h2>
    {#if maker}<span>{maker}</span>{/if}
  </header>
  <div class="face">{@render children()}</div>
  <footer>
    {@render jacks(inputs)}
    {@render foot?.()}
    {@render jacks(outputs)}
  </footer>
</section>

<style>
  .plate {
    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    padding: 11px 26px 15px;
    border-radius: 16px;
    color: var(--print);
    font-family: 'Jost Variable', 'Futura', sans-serif;
    background: var(--paint);
    /* steel edge and ink line; the wall draws the shadow */
    box-shadow:
      inset 0 0 0 2px #17142b,
      inset 0 0 0 6px #b9bcc4,
      inset 2px 2px 0 7px #f5f3ea,
      inset -2px -2px 0 7px #5d6070,
      inset 0 0 0 9px #17142b;
  }
  .enamel {
    position: absolute;
    inset: 9px;
    z-index: -1;
    width: calc(100% - 18px);
    height: calc(100% - 18px);
    border-radius: 8px;
  }
  /* late sun sliding across the gloss */
  .plate::before {
    content: '';
    position: absolute;
    inset: 9px;
    z-index: -1;
    border-radius: 8px;
    pointer-events: none;
    background: linear-gradient(118deg, rgb(255 236 190 / 0.1) 0 16%, transparent 16.4% 23%, rgb(255 236 190 / 0.08) 23.4% 27%, transparent 27.4%);
  }
  header { display: flex; align-items: center; gap: 12px; height: 52px; padding: 0 8px; }
  h2 {
    margin: 0;
    font: 400 37px/1 'Yellowtail', cursive;
    color: #fbf6e6;
    /* chrome, with an ink edge so it reads on pale enamel too */
    -webkit-text-stroke: 4px #17142b;
    paint-order: stroke fill;
    text-shadow: 1px 3px 0 #17142b, 5px 7px 0 rgb(18 14 52 / 0.3);
  }
  header span { margin-left: auto; font-size: 11px; font-weight: 600; letter-spacing: 0.18em; text-transform: uppercase; white-space: nowrap; }
  .face { flex: 1; min-height: 0; }
  footer { display: flex; align-items: center; justify-content: space-between; gap: 16px; height: 42px; padding: 0 6px; }
  .jacks { display: flex; gap: 22px; }
  .stacked footer { height: 50px; padding: 0 4px; align-items: flex-end; }
  .stacked .jacks { gap: 12px; }

  .screw {
    position: absolute;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 1.5px solid #17142b;
    background:
      linear-gradient(var(--turn), transparent 42%, #2a2838 42% 58%, transparent 58%),
      radial-gradient(circle at 32% 28%, #fff, #b4b6bf 45%, #6d7080);
  }
  .s0 { left: 13px; top: 13px; }
  .s1 { right: 13px; top: 13px; }
  .s2 { left: 13px; bottom: 13px; }
  .s3 { right: 13px; bottom: 13px; }
</style>

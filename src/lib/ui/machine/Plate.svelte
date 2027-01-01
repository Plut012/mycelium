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
    /**
     * Makes it a stomp box: a cast body with its name across the middle, and this
     * underneath, where the boot goes.
     */
    tread?: Snippet;
    /** Jacks with their names above, for one too narrow to have them beside. */
    stacked?: boolean;
    children: Snippet;
  };
  let {
    manifest, maker, paint, shapes = [], print = '#f6e9cb', foot, tread, stacked = !!tread, children,
    moduleId, plugs, onPortConnect,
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
      <Jack {port} {moduleId} {stacked} cable={plugs.get(port.id)} onConnect={() => onPortConnect(port.id)} />
    {/each}
  </div>
{/snippet}

<section class="plate" class:pedal={tread} class:stacked style:--paint={paint} style:--print={print} aria-label={manifest.name} data-drag-handle>
  <svg class="enamel" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    {#each shapes as shape}<polygon points={shape.points} fill={shape.fill} />{/each}
  </svg>
  {#if !tread}
    {#each [18, 74, -35, 52] as turn, i}<i class="screw s{i}" style:--turn="{turn}deg"></i>{/each}
    <header>
      <h2>{manifest.name}</h2>
      {#if maker}<span>{maker}</span>{/if}
    </header>
  {/if}
  <div class="face">{@render children()}</div>
  {#if tread}
    <header><h2>{manifest.name}</h2></header>
    <div class="tread">{@render tread()}</div>
  {/if}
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

  /* A stomp box: one thick casting in its own paint, lit along its upper left */
  .pedal { padding: 20px 24px 14px; border-radius: 26px; box-shadow: inset 0 0 0 2px #17142b; }
  .pedal .enamel, .pedal::before { inset: 2px; width: calc(100% - 4px); height: calc(100% - 4px); border-radius: 24px; }
  .pedal::after {
    content: ''; position: absolute; z-index: -1; inset: 2px; border-radius: 24px; pointer-events: none;
    border: 7px solid; border-color: rgb(255 250 230 / 0.5) rgb(23 20 43 / 0.34) rgb(23 20 43 / 0.34) rgb(255 250 230 / 0.5);
    box-shadow: inset 0 0 0 1.5px rgb(23 20 43 / 0.75);
  }
  .pedal header { justify-content: center; height: 46px; padding: 0; }
  .tread { display: grid; align-items: center; min-height: 96px; }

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

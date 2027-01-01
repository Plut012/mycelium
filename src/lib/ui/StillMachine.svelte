<script lang="ts">
  import type { ParamValue } from '$lib/engine/Parameter.js';
  import { moduleRegistry } from '$lib/modules/registry.js';
  import { CELL } from '$lib/rack/grid.js';

  // A real machine, drawn small and switched off. Its engine is never started, so it
  // makes no sound, hears nothing and has nothing to animate.
  type Props = {
    type: string;
    scale?: number;
    /** What its controls are set to, if not as it comes. */
    settings?: Record<string, ParamValue>;
  };
  let { type, scale = 1, settings }: Props = $props();

  // svelte-ignore state_referenced_locally
  const { manifest, component: Front, createEngine } = moduleRegistry.get(type)!;
  const engine = createEngine();
  // svelte-ignore state_referenced_locally
  engine.initParameters(manifest.parameters, settings);

  const width = (manifest.gridWidth ?? 3) * CELL;
  const height = (manifest.gridHeight ?? 4) * CELL;
</script>

<div class="still" inert aria-hidden="true" style:width="{width * scale}px" style:height="{height * scale}px">
  <div style:width="{width}px" style:height="{height}px" style:transform={scale === 1 ? undefined : `scale(${scale})`}>
    <Front {engine} moduleId="still" powered={false} wake={() => {}} plugs={new Map()} />
  </div>
</div>

<style>
  .still { flex: none; pointer-events: none; }
  div > div { transform-origin: 0 0; }
</style>

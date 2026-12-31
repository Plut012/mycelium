<script lang="ts">
  import type { ModuleInstance } from '$lib/engine/Rack.js';
  import { moduleRegistry } from '$lib/modules/registry.js';
  import { CELL } from '$lib/rack/grid.js';
  import { moving } from '$lib/rack/moving.svelte.js';
  import { patching } from '$lib/rack/patching.svelte.js';
  import { getConnectedPorts, removeModule } from '$lib/store/rack.svelte.js';
  import { moduleDrag } from './gestures.js';

  type Props = { instance: ModuleInstance };

  let { instance }: Props = $props();

  const Panel = $derived(moduleRegistry.get(instance.type)!.component);
  const at = $derived(moving.positionOf(instance));
</script>

<!-- One module on the grid: its panel, where it sits, and a way to remove it. -->
<div
  class="module-wrapper"
  class:dragging={moving.current?.moduleId === instance.id}
  style:left="{at.x * CELL}px"
  style:top="{at.y * CELL}px"
  style:width="{instance.size.w * CELL}px"
  style:height="{instance.size.h * CELL}px"
  data-module-id={instance.id}
  use:moduleDrag={instance.id}
>
  <Panel
    engine={instance.engine}
    moduleId={instance.id}
    connectedPorts={getConnectedPorts(instance.id)}
    onPortConnect={(portId: string) => patching.pressPort({ moduleId: instance.id, portId })}
  />
  <button class="module-remove" title="Remove module" onclick={() => removeModule(instance.id)}>&times;</button>
</div>

<style>
  .module-wrapper {
    position: absolute;
    cursor: grab;
    user-select: none;
    z-index: 1;
    padding: 4px;
  }
  .module-wrapper.dragging {
    cursor: grabbing;
    z-index: 100;
    opacity: 0.8;
  }

  /* Full-screen play views cover the cables too, where the browser has no real full screen */
  .module-wrapper:has(:global([data-play-view])) { z-index: 120; }

  .module-remove {
    position: absolute; top: 0; right: 0;
    width: 18px; height: 18px; border-radius: 50%;
    background: rgba(26, 18, 16, 0.9);
    border: 1px solid var(--port-stroke, #5a4a3a);
    color: var(--label-color, #a89880);
    font-size: 13px; line-height: 1;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; opacity: 0;
    transition: opacity 0.15s, border-color 0.12s, color 0.12s;
    z-index: 10; padding: 0;
  }
  .module-wrapper:hover .module-remove { opacity: 1; }
  .module-remove:hover { border-color: #c04040; color: #c04040; }
</style>

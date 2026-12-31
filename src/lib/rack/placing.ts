/** Where modules go when nobody has chosen a place for them. */

import { moduleRegistry } from '$lib/modules/registry.js';
import { addModule, modules } from '$lib/store/rack.svelte.js';
import { findGap } from './grid.js';

/** Add a module in the first gap it fits. */
export function placeModule(typeId: string): void {
  const manifest = moduleRegistry.get(typeId)?.manifest;
  if (!manifest) return;
  const size = { w: manifest.gridWidth ?? 3, h: manifest.gridHeight ?? 4 };
  addModule(typeId, findGap(size, modules.value));
}

/** Where modules go when nobody has chosen a place for them. */

import { moduleRegistry } from '$lib/modules/registry.js';
import { addModule, arrangeRack, modules } from '$lib/store/rack.svelte.js';
import { findGap } from './grid.js';
import { view } from './view.svelte.js';

/** Add a module in the first gap it fits. */
export function placeModule(typeId: string): void {
  const manifest = moduleRegistry.get(typeId)?.manifest;
  if (!manifest) return;
  const size = { w: manifest.gridWidth ?? 3, h: manifest.gridHeight ?? 4 };
  const added = addModule(typeId, findGap(size, modules.value));
  if (added) view.reveal(added.id);
}

/** Arrange the whole rack so signal reads left to right, and show all of it. */
export function tidy(): void {
  arrangeRack();
  view.showAll();
}

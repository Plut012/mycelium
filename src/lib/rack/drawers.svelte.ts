/** The drawers machines are kept in, and which one is open. No looks. */

import { moduleRegistry } from '$lib/modules/registry.js';
import type { Drawer, ModuleManifest } from '$lib/engine/Module.js';
import type { Point } from './cable.js';

/** From making sound to hearing it. */
export const drawerNames: Record<Drawer, string> = {
  play: 'Play', voices: 'Voices', shape: 'Shape', dirt: 'Dirt', space: 'Space', movement: 'Movement', listen: 'Listen',
};
export const drawerIds = Object.keys(drawerNames) as Drawer[];

/** The machines in a drawer. */
export const machinesIn = (drawer: Drawer): ModuleManifest[] =>
  [...moduleRegistry.values()].map((e) => e.manifest).filter((m) => m.drawer === drawer);

/** Every machine there is, in the order of the drawers. */
export const everyMachine = (): ModuleManifest[] => drawerIds.flatMap(machinesIn);

let open = $state<Drawer | null>(null);
/** How much of the wall an open drawer covers, from the bottom, in pixels. */
let reach = $state(0);

export const drawers = {
  /** The one someone opened. */
  get open() { return open; },
  get reach() { return reach; },
  /** Reported by whatever draws them. */
  set reach(pixels: number) { reach = pixels; },

  toggle(drawer: Drawer): void {
    open = open === drawer ? null : drawer;
  },
  close(): void {
    open = null;
  },

  /**
   * Whether a hand at a height is at the drawers, which start where the wall ends.
   * One that is already there stays until it leaves the open drawer.
   */
  isAt({ y }: Point, wallHeight: number, already: boolean): boolean {
    return y > wallHeight - (already ? reach : 0);
  },
};

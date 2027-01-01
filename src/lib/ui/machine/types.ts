import type { ModuleEngine } from '$lib/engine/Module.js';

/** How a machine is wired to the wall. Modules hand this straight to their Plate. */
export interface Mount {
  moduleId: string;
  /** Ports with a cable in them, and each cable's colour. */
  plugs: ReadonlyMap<string, string>;
  onPortConnect: (portId: string) => void;
}

/** What the wall gives every machine. */
export interface MachineProps<Engine extends ModuleEngine> extends Mount {
  engine: Engine;
  /** Whether the mains are on. Without them, lamps and meters are dark. */
  powered: boolean;
  /** Turn the mains on. Call it when someone plays. */
  wake: () => void;
}

/** What a needle points at, and the scale printed behind it. Places run from 0, at rest, to 1. */
export interface Gauge {
  ticks: { at: number; text?: string; hot?: boolean }[];
  read: () => number;
}

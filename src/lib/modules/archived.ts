/**
 * Modules that are gone but may still be in someone's saves. Their code is at
 * the git tags archive/pre-refocus, archive/pre-instruments and archive/freeze.
 */

import { newId } from '$lib/engine/id.js';
import type { RackState } from '$lib/engine/Rack.js';

interface Archived {
  name: string;
  /** The ports sound passed between, for one that sat in the middle of a chain. */
  through?: { in: string; out: string };
}

export const archivedModules: Record<string, Archived> = {
  keyboard: { name: 'Keyboard' },
  fretboard: { name: 'Fretboard' },
  'tin-keys': { name: 'Tin Keys' },
  compass: { name: 'Compass' },
  scroll: { name: 'Scroll' },
  tape: { name: 'Tape' },
  freeze: { name: 'Freeze', through: { in: 'audio_in', out: 'audio_out' } },
};

/**
 * A rack's cables, with the neighbours of archived modules joined where sound
 * passed through them, so the chain still sounds. The joined cable keeps the
 * colour of the one that went in.
 */
export function joinAcross({ modules, connections }: Pick<RackState, 'modules' | 'connections'>): RackState['connections'] {
  let cables = connections;
  for (const { id, type } of modules) {
    const through = archivedModules[type]?.through;
    if (!through) continue;
    const into = cables.filter((c) => c.to.moduleId === id && c.to.portId === through.in);
    const out = cables.filter((c) => c.from.moduleId === id && c.from.portId === through.out);
    cables = [
      ...cables.filter((c) => c.to.moduleId !== id && c.from.moduleId !== id),
      ...into.flatMap((a) => out
        .filter((b) => a.from.moduleId !== b.to.moduleId)
        .map((b, i) => ({ ...a, id: i ? newId() : a.id, to: b.to, pegs: undefined }))),
    ];
  }
  return cables;
}

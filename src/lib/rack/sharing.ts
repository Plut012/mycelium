/** Sharing a wall as a link. */

import { toHash } from '$lib/engine/link.js';
import { modules, rackNow } from '$lib/store/rack.svelte.js';
import { notice } from './notice.svelte.js';

/** `copy` puts text on the clipboard, and throws if it can't. */
export async function shareRack(
  baseURL = location.origin + location.pathname,
  // Browsers only offer a clipboard on https and localhost; without one this throws
  copy = (text: string) => navigator.clipboard.writeText(text),
): Promise<void> {
  if (!modules.value.length) return notice.say({ text: 'Hang a machine first, then share.' });

  const link = baseURL + await toHash(rackNow(''));
  try {
    await copy(link);
    notice.say({ text: 'Link copied.' });
  } catch {
    notice.say({ text: "Couldn't copy the link. Copy it from here:", link, stays: true });
  }
}

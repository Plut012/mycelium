/** Sharing a rack as a link, and what to tell the user about it. No looks. */

import { getRackURL } from '$lib/store/rack.svelte.js';

export interface ShareMessage {
  text: string;
  /** Present when the user has to copy the link themselves. */
  link?: string;
}

const CLEAR_AFTER = 4000;

let message = $state.raw<ShareMessage | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;

/** Messages with nothing left to do clear themselves. */
function say(next: ShareMessage | null): void {
  clearTimeout(timer);
  message = next;
  if (next && !next.link) timer = setTimeout(() => { message = null; }, CLEAR_AFTER);
}

export const sharing = {
  get message() { return message; },

  /** `copy` puts text on the clipboard, and throws if it can't. */
  async share(
    baseURL = location.origin + location.pathname,
    // Browsers only offer a clipboard on https and localhost; without one this throws
    copy = (text: string) => navigator.clipboard.writeText(text),
  ): Promise<void> {
    const hash = await getRackURL();
    if (!hash) return say({ text: 'Add a module first, then share.' });

    const link = baseURL + hash;
    try {
      await copy(link);
      say({ text: 'Link copied.' });
    } catch {
      say({ text: "Couldn't copy the link. Copy it from here:", link });
    }
  },

  dismiss(): void {
    say(null);
  },
};

/** One short message to the user at a time. No looks. */

export interface Notice {
  text: string;
  /** Something for the user to copy. */
  link?: string;
  /** Wait to be dismissed, instead of clearing itself. */
  stays?: boolean;
}

const CLEAR_AFTER = 4000;

let current = $state.raw<Notice | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;

export const notice = {
  get current() { return current; },

  say(next: Notice): void {
    clearTimeout(timer);
    current = next;
    if (!next.stays) timer = setTimeout(() => { current = null; }, CLEAR_AFTER);
  },

  dismiss(): void {
    clearTimeout(timer);
    current = null;
  },
};

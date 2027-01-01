/** One short message to the user at a time. No looks. */

export interface Notice {
  text: string;
  /** Something for the user to copy. */
  link?: string;
  /** Something to do about it. */
  action?: { label: string; run: () => void };
  /** Whose message it is, for one that withdraws it again. */
  about?: 'storage';
  /** Wait to be dismissed, instead of clearing itself. */
  stays?: boolean;
}

const CLEAR_AFTER = 4000;
/** Long enough to notice a mistake and reach for it. */
const CLEAR_ACTION_AFTER = 8000;

let current = $state.raw<Notice | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;

export const notice = {
  get current() { return current; },

  say(next: Notice): void {
    clearTimeout(timer);
    current = next;
    if (!next.stays) timer = setTimeout(() => { current = null; }, next.action ? CLEAR_ACTION_AFTER : CLEAR_AFTER);
  },

  /** Do what it offers. */
  act(): void {
    const action = current?.action;
    notice.dismiss();
    action?.run();
  },

  dismiss(): void {
    clearTimeout(timer);
    current = null;
  },
};

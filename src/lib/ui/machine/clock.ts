/**
 * One clock for every needle and string that follows the sound. It runs at full
 * speed only while something moves, and not at all when nothing is listening.
 */

/** Gets the seconds since its last turn, and says whether it is still moving. */
export type Follower = (seconds: number) => boolean;

/** How often to check for sound while everything is still, in ms. */
const IDLE = 60;

const followers = new Map<Follower, number>();
let frame = 0;
let rest: ReturnType<typeof setTimeout> | undefined;

function tick(now: number): void {
  frame = 0;
  let moving = false;
  for (const [follower, last] of followers) {
    followers.set(follower, now);
    moving = follower(Math.max(0, now - last) / 1000) || moving;
  }
  schedule(moving);
}

function schedule(soon: boolean): void {
  clearTimeout(rest);
  if (!followers.size || frame) return;
  if (soon) frame = requestAnimationFrame(tick);
  else rest = setTimeout(() => { frame ||= requestAnimationFrame(tick); }, IDLE);
}

/** Start following. Returns what stops it. */
export function follow(follower: Follower): () => void {
  followers.set(follower, performance.now());
  schedule(true);
  return () => {
    followers.delete(follower);
    if (followers.size) return;
    clearTimeout(rest);
    cancelAnimationFrame(frame);
    frame = 0;
  };
}

/** Follow only while an element is on the screen. What can't be seen needn't move. */
export function followInView(element: Element, follower: Follower): () => void {
  let stop: (() => void) | undefined;
  const watch = new IntersectionObserver((entries) => {
    stop?.();
    stop = entries.at(-1)!.isIntersecting ? follow(follower) : undefined;
  });
  watch.observe(element);
  return () => {
    watch.disconnect();
    stop?.();
  };
}

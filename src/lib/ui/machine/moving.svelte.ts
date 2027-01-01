import { onDestroy } from 'svelte';
import { Spring, type Feel } from '$lib/rack/motion.js';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A part's position on screen. Redraws only while the part is moving. */
export class Moving {
  at = $state(0);
  private spring: Spring;
  private frame = 0;
  private last = 0;

  constructor(from: () => number, feel: Feel) {
    const start = from();
    this.at = start;
    this.spring = new Spring(start, feel);
    onDestroy(() => cancelAnimationFrame(this.frame));
  }

  /** Let it travel there under its own weight. */
  send(target: number): void {
    if (still()) return this.place(target);
    this.spring.target = target;
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Hold it exactly here. */
  place(position: number): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.spring.place(position);
    this.at = position;
  }

  private tick = (now: number): void => {
    this.spring.step(Math.max(0, now - this.last) / 1000);
    this.last = now;
    if (this.spring.settled) return this.place(this.spring.target);
    this.at = this.spring.position;
    this.frame = requestAnimationFrame(this.tick);
  };
}

/** A tap in the fingertips, on phones that can. */
export function knock(ms: number): void {
  navigator.vibrate?.(ms);
}

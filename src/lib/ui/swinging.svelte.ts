import { Slack, type Point, type Span } from '$lib/rack/cable.js';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The slack of every cable drawn. A cable that goes from a hand to a jack keeps its own, and so keeps swinging. */
const kept = new Map<string, { slack: Slack; users: number }>();

/** A cable's swing on the screen. Redraws only while it's moving. */
export class Swinging {
  swing = $state.raw<Point | undefined>(undefined);
  private slack: Slack;
  private frame = 0;
  private last = 0;

  constructor(private id: string) {
    const known = kept.get(id) ?? { slack: new Slack(), users: 0 };
    known.users++;
    kept.set(id, known);
    this.slack = known.slack;
  }

  follow(span: Span): void {
    if (calm()) return;
    // Over pegs or a finger it's held, and has no belly to swing
    if (span.over?.length) return this.slack.rest();
    if (!this.slack.follow(span) || this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
    this.swing = this.slack.swing;
  }

  private tick = (now: number): void => {
    this.slack.step(Math.max(0, now - this.last) / 1000);
    this.last = now;
    if (this.slack.still) this.slack.rest();
    this.swing = this.slack.still ? undefined : this.slack.swing;
    this.frame = this.slack.still ? 0 : requestAnimationFrame(this.tick);
  };

  stop(): void {
    cancelAnimationFrame(this.frame);
    const known = kept.get(this.id);
    // Whoever draws it next may not be there until after this one goes
    if (known) queueMicrotask(() => { if (!--known.users) setTimeout(() => { if (!known.users) kept.delete(this.id); }, 100); });
  }
}
